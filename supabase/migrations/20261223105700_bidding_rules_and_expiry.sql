-- ============================================================================
-- 1. Cập nhật RPC place_bid():
--    - Kiểm tra đăng nhập, tài khoản bị khóa, đủ 18 tuổi
--    - Khóa dòng sản phẩm (FOR UPDATE) chống race condition
--    - Chặn tự đấu giá, kiểm tra thời gian theo giờ server
--    - Rate limit: tối đa 1 lần / 3 giây cho cùng 1 sản phẩm
--    - Validate 3 điều kiện giá thầu & fallback bidder_username
-- ============================================================================
DROP FUNCTION IF EXISTS public.place_bid(uuid, bigint);

CREATE OR REPLACE FUNCTION public.place_bid(
  p_product_id uuid,
  p_bid_amount bigint
)
RETURNS TABLE (
  bid_id uuid,
  product_id uuid,
  bidder_id uuid,
  bidder_username text,
  bid_amount bigint,
  new_current_price bigint,
  created_at timestamptz
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id uuid;
  v_username text;
  v_dob date;
  v_is_locked boolean;
  v_locked_until timestamptz;
  v_product record;
  v_last_bid_at timestamptz;
  v_min_valid bigint;
  v_now timestamptz := now();
  v_bid_id uuid;
  v_created_at timestamptz;
BEGIN
  v_user_id := auth.uid();
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Bạn cần đăng nhập để đặt giá thầu.' USING ERRCODE = '42501';
  END IF;

  SELECT
    COALESCE(
      NULLIF(TRIM(p.username), ''),
      NULLIF(TRIM(p.full_name), ''),
      NULLIF(SPLIT_PART(u.email, '@', 1), ''),
      'Thành viên'
    ),
    p.date_of_birth,
    p.is_locked,
    p.locked_until
  INTO v_username, v_dob, v_is_locked, v_locked_until
  FROM public.profiles p
  LEFT JOIN auth.users u ON u.id = p.id
  WHERE p.id = v_user_id;

  IF v_is_locked = true AND (v_locked_until IS NULL OR v_locked_until > v_now) THEN
    RAISE EXCEPTION 'Tài khoản của bạn đang bị khóa, không thể đặt giá thầu.' USING ERRCODE = '42501';
  END IF;

  IF v_dob IS NULL OR v_dob > (CURRENT_DATE - INTERVAL '18 years')::date THEN
    RAISE EXCEPTION 'Bạn phải đủ 18 tuổi (cập nhật đúng ngày sinh) mới được tham gia đấu giá.' USING ERRCODE = '42501';
  END IF;

  SELECT * INTO v_product
  FROM public.products
  WHERE id = p_product_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Không tìm thấy sản phẩm đấu giá.' USING ERRCODE = 'P0002';
  END IF;

  IF v_product.approval_status <> 'approved' THEN
    RAISE EXCEPTION 'Sản phẩm chưa được duyệt để đấu giá.' USING ERRCODE = '22023';
  END IF;

  IF v_product.seller_id = v_user_id THEN
    RAISE EXCEPTION 'Bạn không thể tự đặt giá trên sản phẩm của chính mình.' USING ERRCODE = '42501';
  END IF;

  IF v_now < v_product.start_time THEN
    RAISE EXCEPTION 'Phiên đấu giá chưa bắt đầu.' USING ERRCODE = '22023';
  END IF;

  IF v_now >= v_product.end_time THEN
    RAISE EXCEPTION 'Phiên đấu giá đã kết thúc.' USING ERRCODE = '22023';
  END IF;

  -- Thêm alias b. để tránh trùng với cột output created_at
  SELECT MAX(b.created_at) INTO v_last_bid_at
  FROM public.bids b
  WHERE b.product_id = p_product_id AND b.bidder_id = v_user_id;

  IF v_last_bid_at IS NOT NULL AND v_now < (v_last_bid_at + INTERVAL '3 seconds') THEN
    RAISE EXCEPTION 'Bạn thao tác quá nhanh. Vui lòng đợi 3 giây giữa các lượt đặt giá.' USING ERRCODE = '42900';
  END IF;

  IF p_bid_amount IS NULL OR p_bid_amount <= 0 THEN
    RAISE EXCEPTION 'Giá đấu giá phải là số nguyên dương' USING ERRCODE = '22023';
  END IF;

  v_min_valid := v_product.current_price + v_product.bid_step;
  IF p_bid_amount < v_min_valid THEN
    RAISE EXCEPTION 'Giá đấu giá phải lớn hơn hoặc bằng giá hiện tại + Bước giá' USING ERRCODE = '22023';
  END IF;

  IF (p_bid_amount - v_product.starting_price) % v_product.bid_step <> 0 THEN
    RAISE EXCEPTION 'Giá đấu giá phải là bội số của bước giá' USING ERRCODE = '22023';
  END IF;

  INSERT INTO public.bids (product_id, bidder_id, bid_amount, bidder_username)
  VALUES (p_product_id, v_user_id, p_bid_amount, v_username)
  RETURNING id, public.bids.created_at INTO v_bid_id, v_created_at;

  UPDATE public.products
  SET
    current_price = p_bid_amount,
    auction_status = 'active',
    updated_at = v_now
  WHERE id = p_product_id;

  RETURN QUERY
  SELECT
    v_bid_id,
    p_product_id,
    v_user_id,
    v_username,
    p_bid_amount,
    p_bid_amount,
    v_created_at;
END;
$$;

GRANT EXECUTE ON FUNCTION public.place_bid(uuid, bigint) TO authenticated;

-- ============================================================================
-- 2. Chốt các phiên đấu giá đã hết giờ (tạo đơn chờ thanh toán 24h hoặc failed)
-- ============================================================================
CREATE OR REPLACE FUNCTION public.close_expired_auctions()
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_prod record;
  v_top_bid record;
  v_count integer := 0;
  v_now timestamptz := now();
BEGIN
  FOR v_prod IN
    SELECT * FROM public.products
    WHERE approval_status = 'approved'
      AND auction_status IN ('upcoming', 'active')
      AND end_time <= v_now
    FOR UPDATE SKIP LOCKED
  LOOP
    SELECT * INTO v_top_bid
    FROM public.bids
    WHERE product_id = v_prod.id
    ORDER BY bid_amount DESC, created_at ASC
    LIMIT 1;

    IF NOT FOUND THEN
      UPDATE public.products
      SET auction_status = 'failed', updated_at = v_now
      WHERE id = v_prod.id;

      INSERT INTO public.auction_notifications (product_id, recipient_id, notification_type, message)
      VALUES (
        v_prod.id,
        v_prod.seller_id,
        'auction_failed',
        'Phiên đấu giá "' || v_prod.title || '" đã kết thúc nhưng không có lượt đặt giá nào.'
      );
    ELSE
      INSERT INTO public.orders (
        product_id, buyer_id, seller_id, buyer_bid_id,
        winning_price, order_status, won_at, payment_deadline
      )
      VALUES (
        v_prod.id, v_top_bid.bidder_id, v_prod.seller_id, v_top_bid.id,
        v_top_bid.bid_amount, 'pending_payment', v_now, v_now + INTERVAL '24 hours'
      )
      ON CONFLICT (product_id) DO NOTHING;

      UPDATE public.products
      SET auction_status = 'awaiting_payment', updated_at = v_now
      WHERE id = v_prod.id;

      INSERT INTO public.auction_notifications (product_id, recipient_id, notification_type, message)
      VALUES (
        v_prod.id,
        v_top_bid.bidder_id,
        'auction_won',
        'Chúc mừng! Bạn đã thắng đấu giá "' || v_prod.title || '" với giá ' || v_top_bid.bid_amount || ' VND. Vui lòng thanh toán trong vòng 24 giờ.'
      );
    END IF;

    v_count := v_count + 1;
  END LOOP;

  RETURN v_count;
END;
$$;

-- ============================================================================
-- 3. Xử lý đơn quá hạn 24h (trừ 10 điểm, chuyển người thứ 2 hoặc failed)
-- ============================================================================
CREATE OR REPLACE FUNCTION public.process_expired_orders()
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_order record;
  v_second_bid record;
  v_product_title text;
  v_has_second_offer boolean;
  v_count integer := 0;
  v_now timestamptz := now();
BEGIN
  FOR v_order IN
    SELECT * FROM public.orders
    WHERE order_status = 'pending_payment'
      AND payment_deadline <= v_now
    FOR UPDATE SKIP LOCKED
  LOOP
    SELECT title INTO v_product_title FROM public.products WHERE id = v_order.product_id;

    UPDATE public.orders
    SET order_status = 'expired', updated_at = v_now
    WHERE id = v_order.id;

    UPDATE public.profiles
    SET contribution_points = GREATEST(0, contribution_points - 10), updated_at = v_now
    WHERE id = v_order.buyer_id;

    SELECT EXISTS (
      SELECT 1 FROM public.auction_notifications
      WHERE product_id = v_order.product_id
        AND notification_type = 'second_bidder_offer'
    ) INTO v_has_second_offer;

    IF NOT v_has_second_offer THEN
      SELECT * INTO v_second_bid
      FROM public.bids
      WHERE product_id = v_order.product_id
        AND bidder_id <> v_order.buyer_id
      ORDER BY bid_amount DESC, created_at ASC
      LIMIT 1;
    END IF;

    IF NOT v_has_second_offer AND v_second_bid.id IS NOT NULL THEN
      UPDATE public.orders
      SET
        buyer_id = v_second_bid.bidder_id,
        buyer_bid_id = v_second_bid.id,
        winning_price = v_second_bid.bid_amount,
        order_status = 'pending_payment',
        won_at = v_now,
        payment_deadline = v_now + INTERVAL '24 hours',
        updated_at = v_now
      WHERE id = v_order.id;

      INSERT INTO public.auction_notifications (product_id, recipient_id, notification_type, message)
      VALUES (
        v_order.product_id,
        v_second_bid.bidder_id,
        'second_bidder_offer',
        'Người thắng trước đã quá hạn thanh toán. Bạn được quyền mua "' || v_product_title || '" với giá ' || v_second_bid.bid_amount || ' VND trong vòng 24 giờ.'
      );
    ELSE
      UPDATE public.orders
      SET order_status = 'failed', updated_at = v_now
      WHERE id = v_order.id;

      UPDATE public.products
      SET auction_status = 'failed', updated_at = v_now
      WHERE id = v_order.product_id;

      INSERT INTO public.auction_notifications (product_id, recipient_id, notification_type, message)
      VALUES (
        v_order.product_id,
        v_order.seller_id,
        'auction_failed',
        'Sản phẩm "' || v_product_title || '" đã chuyển sang trạng thái Đấu giá thất bại. Bạn có thể đăng lại.'
      );
    END IF;

    v_count := v_count + 1;
  END LOOP;

  RETURN v_count;
END;
$$;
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
  v_is_locked boolean;
  v_locked_until timestamptz;
  v_product record;
  v_min_valid bigint;
  v_now timestamptz := now();
  v_bid_id uuid;
  v_created_at timestamptz;
BEGIN
  v_user_id := auth.uid();
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Bạn cần đăng nhập để đặt giá thầu.' USING ERRCODE = '42501';
  END IF;

  -- Kiểm tra trạng thái tài khoản
  SELECT username, is_locked, locked_until
  INTO v_username, v_is_locked, v_locked_until
  FROM public.profiles
  WHERE id = v_user_id;

  IF v_is_locked = true AND (v_locked_until IS NULL OR v_locked_until > v_now) THEN
    RAISE EXCEPTION 'Tài khoản của bạn đang bị khóa, không thể đặt giá thầu.' USING ERRCODE = '42501';
  END IF;

  -- Khóa dòng sản phẩm để chống race condition khi 2 người đặt cùng lúc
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

  -- Validate 3 điều kiện giá thầu bằng giờ & dữ liệu server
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

  -- Chèn lượt đấu giá mới & cập nhật giá hiện tại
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
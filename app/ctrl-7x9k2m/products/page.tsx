import { Suspense } from 'react';
import { createAdminClient } from '@/lib/supabase/admin';
import { ProductManagementClient } from '@/features/products/components/ProductManagementClient';
import type {
  ApprovalStatus,
  CategoryOption,
  PriceRangeFilter,
  ProductFilterValues,
  ProductItem,
  ProductViewTab,
  SellerOption,
} from '@/features/products/types';

const PAGE_SIZE = 4;

interface PageProps {
  searchParams: Promise<{
    title?: string;
    categoryId?: string;
    sellerName?: string;
    priceRange?: string;
    condition?: string;
    view?: string;
    page?: string;
  }>;
}

function makeShortCode(id: string): string {
  return `SP-${id.replace(/-/g, '').slice(0, 4).toUpperCase()}`;
}

async function ProductsContent({ searchParams }: PageProps) {
  const params = await searchParams;
  const page = Math.max(1, Number(params.page) || 1);
  const activeTab: ProductViewTab = params.view === 'trash' ? 'trash' : 'active';

  const initialFilters: ProductFilterValues = {
    title: params.title?.trim() ?? '',
    categoryId: params.categoryId?.trim() || 'all',
    sellerName: params.sellerName?.trim() ?? '',
    priceRange: (params.priceRange?.trim() || 'all') as PriceRangeFilter,
    condition: params.condition?.trim() || 'all',
  };

  const admin = createAdminClient();

  const [
    categoriesRes,
    profilesRes,
    activeProductsCountRes,
    trashCountRes,
  ] = await Promise.all([
    admin.from('categories').select('id, name, slug').order('name'),
    admin
      .from('profiles')
      .select('id, full_name, email, avatar_url, created_at')
      .order('full_name'),
    admin.from('products').select('seller_id').is('deleted_at', null),
    admin
      .from('products')
      .select('id', { count: 'exact', head: true })
      .not('deleted_at', 'is', null),
  ]);

  const categories: CategoryOption[] = (categoriesRes.data ?? []).map((c) => ({
    id: c.id,
    name: c.name,
    slug: c.slug,
  }));

  const productCountBySeller = new Map<string, number>();
  (activeProductsCountRes.data ?? []).forEach((row) => {
    productCountBySeller.set(
      row.seller_id,
      (productCountBySeller.get(row.seller_id) ?? 0) + 1,
    );
  });

  const activeCount = activeProductsCountRes.data?.length ?? 0;
  const trashCount = trashCountRes.count ?? 0;

  const sellers: SellerOption[] = (profilesRes.data ?? []).map((p) => ({
    id: p.id,
    fullName: p.full_name || p.email || 'Thành viên',
    email: p.email ?? '',
    avatarUrl: p.avatar_url ?? null,
    createdAt: p.created_at,
    productCount: productCountBySeller.get(p.id) ?? 0,
  }));

  const categoryMap = new Map(categories.map((c) => [c.id, c.name]));
  const sellerMap = new Map(sellers.map((s) => [s.id, s]));

  // Lọc sellerIds theo tên người đăng nếu có
  let matchedSellerIds: string[] | null = null;
  if (initialFilters.sellerName) {
    const keyword = initialFilters.sellerName.toLowerCase();
    matchedSellerIds = sellers
      .filter(
        (s) =>
          s.fullName.toLowerCase().includes(keyword) ||
          s.email.toLowerCase().includes(keyword),
      )
      .map((s) => s.id);
  }

  let products: ProductItem[] = [];
  let total = 0;

  if (matchedSellerIds !== null && matchedSellerIds.length === 0) {
    products = [];
    total = 0;
  } else {
    let query = admin.from('products').select('*', { count: 'exact' });

    if (activeTab === 'trash') {
      query = query
        .not('deleted_at', 'is', null)
        .order('deleted_at', { ascending: false });
    } else {
      query = query
        .is('deleted_at', null)
        .order('created_at', { ascending: false });
    }

    if (initialFilters.title) {
      query = query.ilike('title', `%${initialFilters.title}%`);
    }
    if (initialFilters.categoryId !== 'all') {
      query = query.eq('category_id', initialFilters.categoryId);
    }
    if (initialFilters.condition !== 'all') {
      query = query.eq('condition', initialFilters.condition);
    }
    if (matchedSellerIds !== null) {
      query = query.in('seller_id', matchedSellerIds);
    }

    switch (initialFilters.priceRange) {
      case 'under_10m':
        query = query.lt('starting_price', 10_000_000);
        break;
      case '10m_to_50m':
        query = query
          .gte('starting_price', 10_000_000)
          .lte('starting_price', 50_000_000);
        break;
      case '50m_to_100m':
        query = query
          .gte('starting_price', 50_000_000)
          .lte('starting_price', 100_000_000);
        break;
      case 'over_100m':
        query = query.gt('starting_price', 100_000_000);
        break;
      default:
        break;
    }

    const from = (page - 1) * PAGE_SIZE;
    const to = from + PAGE_SIZE - 1;
    const { data, count } = await query.range(from, to);

    total = count ?? 0;
    products = (data ?? []).map((row) => {
      const seller = sellerMap.get(row.seller_id);
      const status = (
        ['pending_review', 'approved', 'rejected', 'cancelled'].includes(
          row.approval_status,
        )
          ? row.approval_status
          : 'pending_review'
      ) as ApprovalStatus;

      return {
        id: row.id,
        shortCode: makeShortCode(row.id),
        title: row.title,
        description: row.description ?? '',
        categoryId: row.category_id ?? '',
        categoryName:
          (row.category_id && categoryMap.get(row.category_id)) ||
          'Chưa phân loại',
        sellerId: row.seller_id,
        sellerName: seller?.fullName ?? 'Không rõ',
        sellerEmail: seller?.email ?? '',
        sellerAvatarUrl: seller?.avatarUrl ?? null,
        sellerCreatedAt: seller?.createdAt ?? null,
        sellerProductCount: seller?.productCount ?? 0,
        startingPrice: Number(row.starting_price ?? 0),
        bidStep: Number(row.bid_step ?? 0),
        startTime: row.start_time,
        endTime: row.end_time,
        approvalStatus: status,
        rejectReason: row.reject_reason,
        condition: row.condition || 'Mới 100%',
        imageUrl: row.image_url,
        createdAt: row.created_at,
        deletedAt: row.deleted_at ?? null,
        deleteReason: row.delete_reason ?? null,
      };
    });
  }

  return (
    <ProductManagementClient
      products={products}
      categories={categories}
      sellers={sellers}
      total={total}
      page={page}
      pageSize={PAGE_SIZE}
      activeTab={activeTab}
      activeCount={activeCount}
      trashCount={trashCount}
      initialFilters={initialFilters}
    />
  );
}

function ProductsLoading() {
  return (
    <div className="space-y-4">
      <div className="h-8 w-56 animate-pulse rounded-lg bg-slate-200" />
      <div className="h-32 animate-pulse rounded-2xl border border-slate-200 bg-white" />
      <div className="h-80 animate-pulse rounded-2xl border border-slate-200 bg-white" />
    </div>
  );
}

export default function AdminProductsPage({ searchParams }: PageProps) {
  return (
    <div className="p-4 sm:p-6">
      <Suspense fallback={<ProductsLoading />}>
        <ProductsContent searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
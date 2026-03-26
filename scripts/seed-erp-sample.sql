-- Seed ERP sample data (idempotent)
-- Safe to run multiple times in Supabase SQL Editor.

DO $$
DECLARE
    v_module_id uuid;
    v_function_id uuid;
    v_doc_id uuid;
BEGIN
    -- ==========================================
    -- Module: Order Management
    -- Function: Confirmed Order Management
    -- Doc: Tao moi don hang sale
    -- ==========================================
    INSERT INTO public.modules(slug, name, order_index)
    VALUES ('order-management', 'Order Management', 10)
    ON CONFLICT (slug)
    DO UPDATE SET
        name = EXCLUDED.name,
        order_index = EXCLUDED.order_index,
        updated_at = now()
    RETURNING id INTO v_module_id;

    INSERT INTO public.functions(module_id, slug, name, order_index)
    VALUES (v_module_id, 'confirmed-order-management', 'Confirmed Order Management', 10)
    ON CONFLICT (module_id, slug)
    DO UPDATE SET
        name = EXCLUDED.name,
        order_index = EXCLUDED.order_index,
        updated_at = now()
    RETURNING id INTO v_function_id;

    SELECT d.id
    INTO v_doc_id
    FROM public.docs d
    JOIN public.doc_translations t
      ON t.doc_id = d.id
     AND t.locale = 'vi'
    WHERE d.function_id = v_function_id
      AND t.slug = 'tao-moi-don-hang-sale'
    LIMIT 1;

    IF v_doc_id IS NULL THEN
        INSERT INTO public.docs(function_id, order_index, published, cover_image_url)
        VALUES (v_function_id, 10, true, '')
        RETURNING id INTO v_doc_id;
    ELSE
        UPDATE public.docs
        SET
            function_id = v_function_id,
            order_index = 10,
            published = true,
            cover_image_url = '',
            updated_at = now()
        WHERE id = v_doc_id;
    END IF;

    INSERT INTO public.doc_translations(doc_id, function_id, locale, title, slug, content)
    VALUES (
        v_doc_id,
        v_function_id,
        'vi',
        'Tạo mới đơn hàng sale',
        'tao-moi-don-hang-sale',
        $vi1$
## 1. Tạo header sale order

### 1.1 Thông tin product detail

#### 1.1.1 Save image
- Tải hình reference của khách hàng lên hệ thống.
- Đặt tên hình theo mã style để dễ truy vết.

#### 1.1.2 Allocate FG item for Sale Order
- Chọn FG item tương ứng với style.
- Kiểm tra size run trước khi allocate.

### 1.2 Size chart template
- Chọn template chuẩn theo nhóm sản phẩm.
- Kiểm tra sai lệch tolerances trước khi xác nhận.

### 1.3 Change Status for Sale Order
- Chuyển trạng thái sang Confirmed sau khi complete thông tin bắt buộc.

## 2. Create PO with style detail

### 2.1 New BPO line creation
### 2.2 Copy PO
### 2.3 Enter size breakdown

#### 2.3.1 Enter by qty
#### 2.3.2 Enter by ratio

### 2.4 Copy size breakdown
$vi1$
    )
    ON CONFLICT (doc_id, locale)
    DO UPDATE SET
        function_id = EXCLUDED.function_id,
        title = EXCLUDED.title,
        slug = EXCLUDED.slug,
        content = EXCLUDED.content,
        updated_at = now();

    INSERT INTO public.doc_translations(doc_id, function_id, locale, title, slug, content)
    VALUES (
        v_doc_id,
        v_function_id,
        'en',
        'Create New Sale Order',
        'create-new-sale-order',
        $en1$
## 1. Create sale order header

### 1.1 Product detail

#### 1.1.1 Save image
- Upload customer reference image.
- Use style code in image name for traceability.

#### 1.1.2 Allocate FG item for Sale Order
- Select FG item mapped to the style.
- Validate size run before allocation.

### 1.2 Size chart template
- Select standard template by product group.
- Validate tolerance differences before confirmation.

### 1.3 Change status for Sale Order
- Move status to Confirmed after all required fields are completed.

## 2. Create PO with style detail

### 2.1 New BPO line creation
### 2.2 Copy PO
### 2.3 Enter size breakdown

#### 2.3.1 Enter by qty
#### 2.3.2 Enter by ratio

### 2.4 Copy size breakdown
$en1$
    )
    ON CONFLICT (doc_id, locale)
    DO UPDATE SET
        function_id = EXCLUDED.function_id,
        title = EXCLUDED.title,
        slug = EXCLUDED.slug,
        content = EXCLUDED.content,
        updated_at = now();

    -- ==========================================
    -- Module: Material Management
    -- Function: Inventory
    -- Doc: Material Receipt Detail
    -- ==========================================
    INSERT INTO public.modules(slug, name, order_index)
    VALUES ('material-management', 'Material Management', 20)
    ON CONFLICT (slug)
    DO UPDATE SET
        name = EXCLUDED.name,
        order_index = EXCLUDED.order_index,
        updated_at = now()
    RETURNING id INTO v_module_id;

    INSERT INTO public.functions(module_id, slug, name, order_index)
    VALUES (v_module_id, 'inventory', 'Inventory', 10)
    ON CONFLICT (module_id, slug)
    DO UPDATE SET
        name = EXCLUDED.name,
        order_index = EXCLUDED.order_index,
        updated_at = now()
    RETURNING id INTO v_function_id;

    SELECT d.id
    INTO v_doc_id
    FROM public.docs d
    JOIN public.doc_translations t
      ON t.doc_id = d.id
     AND t.locale = 'vi'
    WHERE d.function_id = v_function_id
      AND t.slug = 'material-receipt-detail'
    LIMIT 1;

    IF v_doc_id IS NULL THEN
        INSERT INTO public.docs(function_id, order_index, published, cover_image_url)
        VALUES (v_function_id, 10, true, '')
        RETURNING id INTO v_doc_id;
    ELSE
        UPDATE public.docs
        SET
            function_id = v_function_id,
            order_index = 10,
            published = true,
            cover_image_url = '',
            updated_at = now()
        WHERE id = v_doc_id;
    END IF;

    INSERT INTO public.doc_translations(doc_id, function_id, locale, title, slug, content)
    VALUES (
        v_doc_id,
        v_function_id,
        'vi',
        'Material Receipt Detail',
        'material-receipt-detail',
        $vi2$
## Mục tiêu
- Ghi nhận nguyên liệu nhập kho đúng lot, đúng số lượng.

## Quy trình
### 1. Tạo phiếu nhận
### 2. Chọn nhà cung cấp
### 3. Gán lot và vị trí kho
### 4. Xác nhận và posting

## Lưu ý
- Kiểm tra chênh lệch giữa PO và thực nhập trước khi confirm.
$vi2$
    )
    ON CONFLICT (doc_id, locale)
    DO UPDATE SET
        function_id = EXCLUDED.function_id,
        title = EXCLUDED.title,
        slug = EXCLUDED.slug,
        content = EXCLUDED.content,
        updated_at = now();

    INSERT INTO public.doc_translations(doc_id, function_id, locale, title, slug, content)
    VALUES (
        v_doc_id,
        v_function_id,
        'en',
        'Material Receipt Detail',
        'material-receipt-detail',
        $en2$
## Objective
- Record received material accurately by lot and quantity.

## Process
### 1. Create receipt
### 2. Select vendor
### 3. Assign lot and location
### 4. Confirm and post

## Notes
- Validate differences between PO and received quantity before confirmation.
$en2$
    )
    ON CONFLICT (doc_id, locale)
    DO UPDATE SET
        function_id = EXCLUDED.function_id,
        title = EXCLUDED.title,
        slug = EXCLUDED.slug,
        content = EXCLUDED.content,
        updated_at = now();
END
$$;
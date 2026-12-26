<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;

class DatabaseSeeder extends Seeder
{
    /**
     * Seed the application's database.
     */
    public function run(): void
    {
        // 1. Seed Admins (Super Admin / Ops Manager)
        DB::table('admins')->insertOrIgnore([
            [
                'id' => 1,
                'username' => 'admin',
                'email' => 'admin@smollan.com.vn',
                'password_hash' => Hash::make('123456'),
                'full_name' => 'Nguyễn Quản Trị (Ops Manager)',
                'phone' => '0901234567',
                'admin_level' => 'SUPER_ADMIN',
                'is_active' => 1,
                'created_at' => now(),
            ],
        ]);

        // 2. Seed Roles (3 vai trò tác nghiệp)
        DB::table('roles')->insertOrIgnore([
            ['id' => 'KAS', 'role_name' => 'Giám sát bán hàng (KAS)', 'description' => 'Duyệt kết quả audit, kích hoạt ToVisit 2, phản hồi FS'],
            ['id' => 'AUDITOR', 'role_name' => 'Nhân viên thị trường (MER)', 'description' => 'Check-in GPS, chụp ảnh selfie, ghi âm, đếm facing'],
            ['id' => 'CLIENT', 'role_name' => 'Đại diện Khách hàng (Heineken)', 'description' => 'Xem báo cáo Realtime HeiView, mở khiếu nại Dispute'],
        ]);

        // 3. Seed Users (KAS, MER, Client)
        DB::table('users')->insertOrIgnore([
            [
                'id' => 1,
                'username' => '80706938',
                'password_hash' => Hash::make('80706938'),
                'full_name' => 'NGUYỄN THỊ HỒNG DUNG (KAS MF1)',
                'email' => 'kas.dung@smollan.com.vn',
                'phone' => '0902345678',
                'role_id' => 'KAS',
                'status' => 'ACTIVE',
                'created_at' => now(),
            ],
            [
                'id' => 2,
                'username' => '80706761',
                'password_hash' => Hash::make('80706761'),
                'full_name' => 'PHẠM THỊ HỒNG NGỌC (KAS MF3)',
                'email' => 'kas.ngoc@smollan.com.vn',
                'phone' => '0902345679',
                'role_id' => 'KAS',
                'status' => 'ACTIVE',
                'created_at' => now(),
            ],
            [
                'id' => 3,
                'username' => '70900008',
                'password_hash' => Hash::make('70900008'),
                'full_name' => 'Nguyễn Mạc Khánh Bank (MER)',
                'email' => 'mer.bank@smollan.com.vn',
                'phone' => '0903456789',
                'role_id' => 'AUDITOR',
                'status' => 'ACTIVE',
                'created_at' => now(),
            ],
            [
                'id' => 4,
                'username' => '70900009',
                'password_hash' => Hash::make('70900009'),
                'full_name' => 'Đỗ Nguyên Bảo (MER)',
                'email' => 'mer.bao@smollan.com.vn',
                'phone' => '0903456790',
                'role_id' => 'AUDITOR',
                'status' => 'ACTIVE',
                'created_at' => now(),
            ],
            [
                'id' => 5,
                'username' => 'client1',
                'password_hash' => Hash::make('1111111'),
                'full_name' => 'Đại diện MOFT Heineken 1',
                'email' => 'client1@heineken.com',
                'phone' => '0904567890',
                'role_id' => 'CLIENT',
                'status' => 'ACTIVE',
                'created_at' => now(),
            ],
        ]);

        // 4. Seed Merchandisers (Liên kết KAS)
        DB::table('merchandisers')->insertOrIgnore([
            [
                'id' => '70900008',
                'full_name' => 'Nguyễn Mạc Khánh Bank',
                'phone' => '0903456789',
                'area_id' => 'MF1',
                'kas_id' => 1,
                'status' => 'ACTIVE',
                'created_at' => now(),
            ],
            [
                'id' => '70900009',
                'full_name' => 'Đỗ Nguyên Bảo',
                'phone' => '0903456790',
                'area_id' => 'MF1',
                'kas_id' => 1,
                'status' => 'ACTIVE',
                'created_at' => now(),
            ],
        ]);

        // 5. Seed Danh mục bia HeiView MOFT
        DB::table('products')->insertOrIgnore([
            [
                'id' => 'HNK_SILVER_330_CAN',
                'product_name' => 'Heineken Silver 330ml Lon',
                'brand' => 'Heineken',
                'group_code' => 'GROUP_1',
                'group_name' => 'Cao cấp nhẹ êm',
                'picos_image_url' => null,
                'default_facing' => 12,
                'is_active' => 1,
                'created_at' => now(),
            ],
            [
                'id' => 'HNK_ORIGINAL_330_CAN',
                'product_name' => 'Heineken Original 330ml Lon',
                'brand' => 'Heineken',
                'group_code' => 'GROUP_2',
                'group_name' => 'Cao cấp đậm vị',
                'picos_image_url' => null,
                'default_facing' => 18,
                'is_active' => 1,
                'created_at' => now(),
            ],
            [
                'id' => 'TGR_CRYSTAL_330_CAN',
                'product_name' => 'Tiger Crystal 330ml Lon',
                'brand' => 'Tiger',
                'group_code' => 'GROUP_1',
                'group_name' => 'Cao cấp nhẹ êm',
                'picos_image_url' => null,
                'default_facing' => 14,
                'is_active' => 1,
                'created_at' => now(),
            ],
            [
                'id' => 'TGR_REGULAR_330_CAN',
                'product_name' => 'Tiger Regular 330ml Lon',
                'brand' => 'Tiger',
                'group_code' => 'GROUP_2',
                'group_name' => 'Cao cấp đậm vị',
                'picos_image_url' => null,
                'default_facing' => 16,
                'is_active' => 1,
                'created_at' => now(),
            ],
            [
                'id' => 'BVT_330_CAN',
                'product_name' => 'Bia Việt 330ml Lon',
                'brand' => 'Bia Viet',
                'group_code' => 'GROUP_4',
                'group_name' => 'Phổ thông dễ uống',
                'picos_image_url' => null,
                'default_facing' => 8,
                'is_active' => 1,
                'created_at' => now(),
            ],
            [
                'id' => 'LAR_SMOOTH_330_CAN',
                'product_name' => 'Larue Smooth 330ml Lon',
                'brand' => 'Larue',
                'group_code' => 'GROUP_4',
                'group_name' => 'Phổ thông dễ uống',
                'picos_image_url' => null,
                'default_facing' => 6,
                'is_active' => 1,
                'created_at' => now(),
            ],
        ]);
    }
}

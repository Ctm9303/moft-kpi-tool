<?php
require 'C:/Users/ctmde/OneDrive/Desktop/Duan/backend/vendor/autoload.php';

use Illuminate\Support\Str;

$headers = [
    'Mã cửa hàng', 'Tên cửa hàng', 'Nhóm cửa hàng', 'Khu vực', 'Tỉnh/Thành phố',
    'Quận huyện', 'Tình trạng', 'Geo point', 'Địa chỉ', 'Segment', 'Tier', 'Loại outlet',
    'Area', 'BU', 'Special Province', 'PROMO', 'Mã Outlet', 'Tên Outlet', 'ProvinceName', 'WardName'
];

foreach ($headers as $h) {
    echo $h . " => " . Str::slug($h, '_') . "\n";
}

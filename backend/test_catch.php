<?php
ini_set('memory_limit', '1024M');
set_time_limit(300);

require 'C:/Users/ctmde/OneDrive/Desktop/Duan/backend/vendor/autoload.php';
$app = require_once 'C:/Users/ctmde/OneDrive/Desktop/Duan/backend/bootstrap/app.php';
$app->make(Illuminate\Contracts\Console\Kernel::class)->bootstrap();

use Maatwebsite\Excel\Facades\Excel;
use App\Imports\OutletsImport;
use App\Models\Outlet;

$excelPath = 'C:/Users/ctmde/.gemini/antigravity/brain/79d23237-0d85-43b2-9d57-c3987f3abf1c/.user_uploaded/media_1794399873387_c4125614.xlsx';

try {
    $import = new OutletsImport(202611);
    Excel::import($import, $excelPath);
    echo "SUCCESS: " . $import->getRowCount() . " imported!\n";
    echo "Total outlets now in DB: " . Outlet::count() . "\n";
} catch (\Throwable $e) {
    echo "ERROR: " . $e->getMessage() . "\n";
    echo "File: " . $e->getFile() . " Line: " . $e->getLine() . "\n";
}

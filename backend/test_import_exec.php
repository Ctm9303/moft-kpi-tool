<?php
require 'C:/Users/ctmde/OneDrive/Desktop/Duan/backend/vendor/autoload.php';
$app = require_once 'C:/Users/ctmde/OneDrive/Desktop/Duan/backend/bootstrap/app.php';
$app->make(Illuminate\Contracts\Console\Kernel::class)->bootstrap();

use Maatwebsite\Excel\Facades\Excel;
use App\Imports\OutletsImport;
use App\Models\Outlet;

$filePath = 'C:/Users/ctmde/OneDrive/Desktop/MOFT_KPI_Tool_Source_195MER_2026-07-30/moft_site/mau_thang_8.csv';
$import = new OutletsImport(202608);
Excel::import($import, $filePath);
echo "Imported count: " . $import->getRowCount() . "\n";
echo "Total outlets now in DB: " . Outlet::count() . "\n";

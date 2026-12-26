<?php

require __DIR__ . '/vendor/autoload.php';
$app = require_once __DIR__ . '/bootstrap/app.php';
$kernel = $app->make(Illuminate\Contracts\Console\Kernel::class);
$kernel->bootstrap();

use App\Models\Staff;
use App\Models\User;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\DB;

Staff::truncate();

$csvData = <<<'CSV'
hanoi190,ĐỖ XUÂN TRƯỜNG,025203007653,,,,true,,,,,Full_time,MM,hanoi190,doxuant35@gmail.com,,true,,2026-11-30T13:11:41.000+07:00,2026-11-30T13:11:41.000+07:00,(MM) Male-Mer,TIẾN ĐỖ
brvt142,BÙI THỊ DIỄM MY,093197004089,,,,true,,,,,Full_time,MM,brvt142,btdmy771@gmail.com,,true,,2026-11-04T10:54:37.000+07:00,2026-11-28T14:17:22.000+07:00,(MM) Male-Mer,DEDICATED - TUẤN LÊ
bacninh21,NGUYỄN THỊ DIỆP,027191003918,,,,true,,,,,Full_time,MM,bacninh21,diep91@gmail.com,,true,,2026-11-28T14:08:59.000+07:00,2026-11-28T14:08:59.000+07:00,(MM) Male-Mer,TIẾN ĐỖ
bacninh20,VŨ VĂN GIÁP,027087002035,,,,true,,,,,Full_time,MM,bacninh20,vangiap87@gmail.com,,true,,2026-11-28T13:13:47.000+07:00,2026-11-28T13:13:47.000+07:00,(MM) Male-Mer,TIẾN ĐỖ
80703500,VO THANH DONG,,,,,true,,,,,client_view,SS,80703500,VOD06@heiway.net,,true,,2026-11-18T13:41:20.000+07:00,2026-11-26T11:22:23.000+07:00,(client_view) SS/ASM/RCM,
binhphuoc12,CAO MINH TRÍ,079082032536,,,,true,,,,,Full_time,MM,binhphuoc12,minhtri1101982@gmail.com,,true,,2026-11-25T10:21:07.000+07:00,2026-11-25T10:21:07.000+07:00,(MM) Male-Mer,TÂM NGUYỄN
hatinh12,LÊ VIẾT LƯỢNG,040073015587,,,,true,,,,,Full_time,MM,hatinh12,leluong1973@gmail.com,,true,,2026-11-23T15:05:06.000+07:00,2026-11-23T15:05:06.000+07:00,(MM) Male-Mer,TIẾN ĐỖ
pct22463,Nguyen Cam Van,,,,,true,,,,,full_time,PC,pct22463,,,true,,2026-11-04T13:46:10.000+07:00,2026-11-23T10:58:51.000+07:00,(PC) PC Team,
binhduong228,NGUYỄN THANH PHƯƠNG,079093022129,,,,,,,2026-11-21,Full_time,MM,binhduong228,phuonghonguyen2911@gmail.com,,true,,2026-09-29T12:09:05.000+07:00,2026-11-21T15:43:23.000+07:00,(MM) Male-Mer,TIẾN ĐỖ
hatinh002,Bùi Văn Đương,,,,,,,,2026-11-20,full_time,MM,hatinh002,,,true,,2025-11-06T15:53:04.000+07:00,2026-11-20T17:50:56.000+07:00,(MM) Male-Mer,TIẾN ĐỖ
bacninh18,NGUYỄN ANH TUẤN,033090006818,,,,,,,,2026-11-20,Full_time,MM,bacninh18,anhtuan08@gmail.com,,true,,2026-11-16T10:48:11.000+07:00,2026-11-20T17:50:40.000+07:00,(MM) Male-Mer,TIẾN ĐỖ
qceoe116,TRẦN BÙI TRÀ MY,,,,,true,,,,,full_time,QC,qceoe116,,,true,,2026-11-20T11:43:50.000+07:00,2026-11-20T11:43:50.000+07:00,(QC) QC Smollan,
80704164,Đoàn Anh Quân,,,,,true,,,,,full_time,CLIENT,80704164,,,true,,2025-08-12T05:57:13.000+07:00,2026-08-17T13:48:28.000+07:00,KAS,
80706938,NGUYỄN THỊ HỒNG DUNG,,,,,true,,,,,full_time,CLIENT,80706938,NGUYTD78@heiway.net,,true,,2026-08-13T13:39:41.000+07:00,2026-08-17T13:48:32.000+07:00,KAS,
80700389,Đinh Hữu Phúc Thành,,,,,true,,,,,full_time,CLIENT,80700389,,,true,,2025-05-21T14:57:21.000+07:00,2026-08-17T13:48:26.000+07:00,KAS,
admineoe4,Nguyễn Thị Quế Chi,,,,,true,,,,,full_time,subadmin,admineoe4,salinanguyen231297@gmail.com,,true,,2026-10-07T15:18:34.000+07:00,2026-10-07T15:18:34.000+07:00,subadmin,TUYỀN
1616650,NGUYEN TRONG TIEN,,,,,true,,,,,full_time,CLIENT,1616650,NGUYTT101@heiway.net,,true,,2025-08-04T17:15:28.000+07:00,2026-08-17T13:48:22.000+07:00,DSM,
80706995,Lê Thị Minh Châu,,0949741234,,true,,,,,full_time,CLIENT,80706995,LETHICO3@heiway.net,,true,,2026-09-11T17:39:19.000+07:00,2026-09-11T17:39:19.000+07:00,KAS,
80706761,Pham Thi Hong Ngoc,,,,,true,,,,,full_time,CLIENT,80706761,PHAMN54@heiway.net,,true,,2025-10-15T14:40:45.000+07:00,2026-08-17T13:48:31.000+07:00,KAS,
qceoe114,Đinh Trần Kim Huyền,,,,,false,,,,2026-11-17,full_time,QC,qceoe114,,,false,,2026-10-19T09:53:21.000+07:00,2026-11-17T14:53:37.000+07:00,Fulltime,
qceoe115,TRẦN ANH VIỆT,,,,,true,,,,,full_time,QC,qceoe115,,,true,,2026-11-17T13:22:48.000+07:00,2026-11-17T13:22:48.000+07:00,Fulltime,
1000086,Trần Thị Tuyết Nga Hcm,,,,,true,,,,,full_time,SP,,,,,,2026-02-06T10:30:11.000+07:00,2026-02-06T10:30:11.000+07:00,SP,
CSV;

$lines = explode("\n", trim($csvData));

$count = 0;
foreach ($lines as $line) {
    if (empty(trim($line))) continue;
    $row = str_getcsv($line);
    if (count($row) < 2) continue;

    $staffCode = trim($row[0]);
    $fullName = trim($row[1]);
    $cmnd = trim($row[2] ?? '') ?: null;
    $phone = trim($row[3] ?? '') ?: null;
    $address = trim($row[4] ?? '') ?: null;

    // Tìm vị trí của loại nhân viên (full_time / part_time / client_view)
    $typeIdx = -1;
    foreach ($row as $idx => $val) {
        $v = strtolower(trim($val));
        if (in_array($v, ['full_time', 'full time', 'part_time', 'part time', 'client_view'])) {
            $typeIdx = $idx;
            break;
        }
    }

    if ($typeIdx !== -1) {
        $staffType = trim($row[$typeIdx]);
        $roleCode = trim($row[$typeIdx + 1] ?? 'MM') ?: 'MM';
        $username = trim($row[$typeIdx + 2] ?? '') ?: $staffCode;
        $email = trim($row[$typeIdx + 3] ?? '') ?: "{$username}@smollan.com.vn";
        $isAdmin = in_array(strtolower(trim($row[$typeIdx + 4] ?? '0')), ['true', '1']);
        $accountStatus = in_array(strtolower(trim($row[$typeIdx + 5] ?? 'true')), ['true', '1']);
        $endDate = trim($row[$typeIdx - 1] ?? '') ?: null;
        if (!preg_match('/^\d{4}-\d{2}-\d{2}/', $endDate)) {
            $endDate = null;
        }
    } else {
        $staffType = 'full_time';
        $roleCode = 'MM';
        $username = $staffCode;
        $email = "{$username}@smollan.com.vn";
        $isAdmin = false;
        $accountStatus = true;
        $endDate = null;
    }

    // Is working: nếu có ngày nghỉ việc thì false, hoặc kiểm tra true/false trong hàng
    $isWorking = $endDate ? false : true;
    foreach (array_slice($row, 5, 3) as $chk) {
        if (strtolower(trim($chk)) === 'false') $isWorking = false;
        if (strtolower(trim($chk)) === 'true') $isWorking = true;
    }
    if ($endDate) $isWorking = false;

    // positionTitle và Teamlead ở 2 cột cuối cùng
    $positionTitle = trim($row[count($row) - 2] ?? '') ?: $roleCode;
    $teamlead = trim($row[count($row) - 1] ?? '') ?: null;

    // Ngày tạo và Cập nhật (nếu là dạng ISO timestamp)
    $createdAt = now();
    $updatedAt = now();
    foreach ($row as $cell) {
        if (preg_match('/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/', trim($cell))) {
            if ($createdAt === null || $createdAt == now()) {
                $createdAt = date('Y-m-d H:i:s', strtotime(trim($cell)));
            } else {
                $updatedAt = date('Y-m-d H:i:s', strtotime(trim($cell)));
            }
        }
    }

    Staff::create([
        'staff_code' => $staffCode,
        'full_name' => $fullName,
        'cmnd' => $cmnd,
        'phone' => $phone,
        'address' => $address,
        'is_working' => $isWorking,
        'work_hours_per_week' => 40,
        'end_date' => $endDate,
        'staff_type' => $staffType,
        'role_code' => $roleCode,
        'username' => $username,
        'email' => $email,
        'is_admin' => $isAdmin,
        'account_status' => $accountStatus,
        'password' => Hash::make($username),
        'position_title' => $positionTitle,
        'teamlead' => $teamlead,
        'created_at' => $createdAt,
        'updated_at' => $updatedAt,
    ]);

    // Đồng bộ tài khoản sang bảng users
    $mapRole = match (strtoupper($roleCode)) {
        'CLIENT', 'DSM', 'SR', 'ASM', 'RCM', 'SS' => 'CLIENT',
        'KAS' => 'KAS',
        'QC', 'SUBADMIN', 'ADMIN' => 'ADMIN',
        default => 'AUDITOR',
    };

    User::updateOrCreate(
        ['username' => $username],
        [
            'full_name' => $fullName,
            'email' => $email,
            'phone' => $phone,
            'role_id' => $mapRole,
            'status' => $accountStatus ? 'ACTIVE' : 'LOCKED',
            'password_hash' => Hash::make($username),
        ]
    );

    $count++;
}

echo "STAFFS_PERFECTLY_SEEDED_{$count}\n";

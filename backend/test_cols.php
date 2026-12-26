<?php
$h = str_getcsv("Mã nhân viên,Tên nhân viên,CMND,SDT,Địa chỉ,Đang làm việc,Giờ làm việc/tuần,Ngày sinh,Ngày bắt đầu,Ngày nghỉ việc,Loại nhân viên,Chức vụ,Tài khoản,Email,Tài khoản quản trị,Tình trạng tài khoản,Mật khẩu,Ngày tạo,Cập nhập,positionTitle,Teamlead");
$r = str_getcsv("hanoi190,ĐỖ XUÂN TRƯỜNG,025203007653,,,,true,,,,,Full_time,MM,hanoi190,doxuant35@gmail.com,,true,,2026-11-30T13:11:41.000+07:00,2026-11-30T13:11:41.000+07:00,(MM) Male-Mer,TIẾN ĐỖ");

print_r($r);

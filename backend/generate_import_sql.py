import openpyxl

PROVINCE_TO_BU = {
  "thành phố hồ chí minh": ("GHCM", 0, "MF2"),
  "tỉnh đồng nai": ("GHCM", 0, "MF3"),
  "tỉnh bà rịa-vũng tàu": ("GHCM", 0, "MF1"),
  "tỉnh bà rịa - vũng tàu": ("GHCM", 0, "MF1"),
  "tỉnh bình dương": ("GHCM", 0, "MF2"),
  "tỉnh bình phước": ("GHCM", 0, "MF1"),
  "thành phố hà nội": ("NORTH", 1, "MF2"),
  "thành phố hải phòng": ("NORTH", 1, "MF3"),
  "tỉnh bắc ninh": ("NORTH", 0, "MF1"),
  "tỉnh hà tĩnh": ("NORTH", 0, "MF1"),
  "tỉnh hưng yên": ("NORTH", 0, "MF1"),
  "tỉnh lào cai": ("NORTH", 0, "MF1"),
  "tỉnh nghệ an": ("NORTH", 0, "MF1"),
  "tỉnh ninh bình": ("NORTH", 0, "MF2"),
  "tỉnh phú thọ": ("NORTH", 0, "MF1"),
  "tỉnh quảng ninh": ("NORTH", 0, "MF1"),
  "tỉnh thái nguyên": ("NORTH", 0, "MF1"),
  "tỉnh thanh hóa": ("NORTH", 0, "MF1"),
  "thành phố đà nẵng": ("Central Mid", 1, "MF2"),
  "thành phố huế": ("Central Mid", 0, "MF1"),
  "tỉnh quảng trị": ("Central Mid", 0, "MF1"),
  "tỉnh quảng ngãi": ("Central Coast", 0, "MF3"),
  "tỉnh gia lai": ("Central Coast", 0, "MF2"),
  "tỉnh đắk lắk": ("Central Highland", 0, "MF2"),
  "tỉnh lâm đồng": ("Central Highland", 0, "MF2"),
  "tỉnh khánh hòa": ("Central Coast", 1, "MF3"),
}

ACCOUNT_RULES = {
  "7-ELEVEN": "7-ELEVEN", "AEON": "AEON", "BHX": "BHX", "BIG C": "GO",
  "B'S MART": "B'S MART", "CIRCLE K": "CIRCLE K", "CO.OPFOOD": "CO.OPFOOD",
  "CO.OPMART": "CO.OPMART", "COOP": "CO.OPMART", "COOPMART": "CO.OPMART",
  "EMART": "EMART", "GO": "GO", "GS25": "GS25", "LOTTE": "LOTTE",
  "MEGA": "MEGA", "MINI GO": "MINI GO", "MINIGO": "MINI GO", "MINISTOP": "MINISTOP",
  "SATRA": "SATRA", "SATRAFOODS": "SATRAFOODS", "TOPS": "TOPS",
  "TOPS MARKET": "TOPS", "WIN+": "WIN+", "WINMART": "WINMART", "WM": "WINMART",
  "CO.OPSMILE": "CO.OPSMILE", "FAMILY MART": "FAMILY", "FAMILY": "FAMILY"
}

excel_path = r'C:\Users\ctmde\.gemini\antigravity\brain\79d23237-0d85-43b2-9d57-c3987f3abf1c\.user_uploaded\media_1794399873387_c4125614.xlsx'
wb = openpyxl.load_workbook(excel_path, data_only=True, read_only=True)
ws = wb['UCA_MER']

rows = list(ws.iter_rows(values_only=True))
print("Read", len(rows), "rows")

sql_file = r'C:\Users\ctmde\OneDrive\Desktop\Duan\backend\import_outlets.sql'
with open(sql_file, 'w', encoding='utf-8') as f:
    f.write("SET FOREIGN_KEY_CHECKS=0;\n")
    
    unique_ids = set()
    values_list = []

    for r in rows[1:]:
        if not r or len(r) < 18:
            continue

        # Smart ID detection: check col 7 first (Mã Outlet2 has real IDs 61400051), then col 6
        cand_id = str(r[7]).strip() if r[7] else ""
        if not cand_id.isdigit():
            cand_id = str(r[6]).strip() if r[6] else ""
        
        oid = cand_id
        if not oid or oid in unique_ids:
            continue
        unique_ids.add(oid)

        name = str(r[8]).replace("'", "''").strip() if r[8] else "Điểm bán lẻ MOFT"
        raw_acc = str(r[9]).strip().upper() if r[9] else ""
        tier = str(r[10]).strip() if r[10] else "Silver"
        addr = str(r[11]).replace("'", "''").strip() if r[11] else ""
        area_id = str(r[12]).strip() if r[12] else "MF2"
        lng = float(r[13]) if r[13] is not None and str(r[13]).replace('.','',1).replace('-','',1).isdigit() else 106.7008
        lat = float(r[14]) if r[14] is not None and str(r[14]).replace('.','',1).replace('-','',1).isdigit() else 10.7768
        raw_seg = str(r[15]).lower() if r[15] else ""
        prov = str(r[17]).replace("'", "''").strip() if r[17] else "Thành phố Hồ Chí Minh"
        ward = str(r[18]).replace("'", "''").strip() if r[18] else ""

        # Normalize Segment
        if "super" in raw_seg or "hyper" in raw_seg or raw_seg == "h&s":
            seg = "H&S"
        elif "cvs" in raw_seg:
            seg = "CVS"
        else:
            seg = "Mini"

        # Normalize Account & SGC
        if raw_acc == "SGC":
            acc = "COOPXTRA" if "xtra" in name.lower() else "CO.OPMART"
        elif raw_acc in ACCOUNT_RULES:
            acc = ACCOUNT_RULES[raw_acc]
        elif raw_acc.startswith("WIN+") or raw_acc.startswith("WINLIFE") or raw_acc.startswith("W1-") or raw_acc.startswith("W4-"):
            acc = "WIN+"
        elif raw_acc in ["WM", "WINMART"]:
            acc = "WINMART"
        else:
            acc = "Others"

        acc = acc.replace("'", "''")
        tier = tier.replace("'", "''")

        # Special Province
        p_lower = prov.lower()
        spec = 1 if any(k in p_lower for k in ["hà nội", "hải phòng", "đà nẵng", "khánh hòa", "phú yên"]) else 0

        values_list.append(f"('{oid}', '{name}', '{acc}', '{tier}', '{seg}', '{addr}', '{ward}', '{ward}', '{prov}', '{area_id}', {spec}, {lat}, {lng}, 1)")

    # Write in chunks of 500
    chunk_size = 500
    for i in range(0, len(values_list), chunk_size):
        chunk = values_list[i:i + chunk_size]
        f.write("INSERT INTO outlets (id, name, account, tier, segment, address, ward, district, province, area_id, special_province, latitude, longitude, is_active) VALUES\n")
        f.write(",\n".join(chunk))
        f.write("\nON DUPLICATE KEY UPDATE name=VALUES(name), account=VALUES(account), tier=VALUES(tier), segment=VALUES(segment), address=VALUES(address), ward=VALUES(ward), district=VALUES(district), province=VALUES(province), area_id=VALUES(area_id), special_province=VALUES(special_province), latitude=VALUES(latitude), longitude=VALUES(longitude);\n\n")

    f.write("SET FOREIGN_KEY_CHECKS=1;\n")

print(f"Generated SQL for {len(unique_ids)} unique outlets successfully!")

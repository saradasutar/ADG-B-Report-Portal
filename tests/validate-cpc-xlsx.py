import sys
from zipfile import ZipFile
from xml.etree import ElementTree as ET
from openpyxl import load_workbook

path=sys.argv[1]
with ZipFile(path) as z:
    assert z.testzip() is None
    for name in z.namelist():
        if name.endswith((".xml",".rels")):
            ET.fromstring(z.read(name))
    ns="{http://schemas.openxmlformats.org/spreadsheetml/2006/main}"
    order=["sheetPr","dimension","sheetViews","sheetFormatPr","cols","sheetData","autoFilter","mergeCells","pageMargins","pageSetup"]
    for i in range(1,7):
        root=ET.fromstring(z.read(f"xl/worksheets/sheet{i}.xml"))
        children=[c.tag.removeprefix(ns) for c in root]
        assert children==order, (i,children)
book=load_workbook(path)
assert book.sheetnames==["Annexure "+x for x in "LNOPQR"]
for sheet in book:
    assert sheet["A1"].value=="8th Central Pay Commission — ADG(B) Consolidated Data"
    assert sheet["B6"].value=="ADG(B)"
    assert sheet["D6"].value==12
    assert sheet["D7"].value==0
    assert sheet["D8"].value is None
    assert sheet["E6"].value=="Pay Level 12 & <office> – Karnataka"
    assert sheet["E7"].value=="=1+1" and sheet["E7"].data_type=="s"
    assert sheet.freeze_panes=="A6"
    assert sheet.auto_filter.ref=="A5:E8"
print("Six-sheet workbook opened and cell values, XML ordering, filters and freeze panes verified.")

official_path=path.removesuffix(".xlsx")+"-official.xlsx"
with ZipFile(official_path) as z:
    assert z.testzip() is None
    for name in z.namelist():
        if name.endswith((".xml",".rels")):
            ET.fromstring(z.read(name))
    for i in range(1,7):
        root=ET.fromstring(z.read(f"xl/worksheets/sheet{i}.xml"))
        assert [c.tag.removeprefix(ns) for c in root]==order
official=load_workbook(official_path)
assert official.sheetnames==["Annexure "+x for x in "LNOPQR"]
assert [s.max_column for s in official]==[32,19,12,3,8,13]
for sheet in official:
    assert sheet.freeze_panes=="A6"
    assert not any(c.value in ("Parent Office","Sub-office / Unit") for c in sheet[5])
for sheet,serials in zip(official, [range(1,33),range(1,19),range(1,12),range(11,13),range(44,51),range(1,13)]):
    headers=sheet[5] if sheet.title=="Annexure L" else sheet[5][1:]
    assert all(str(c.value).endswith(f"({n})") for c,n in zip(headers,serials))
for sheet in list(official)[1:]:
    assert sheet["A6"].value=="Level 1" and sheet["A30"].value=="Level 18"
    assert sheet.max_row==30
assert official["Annexure L"]["I6"].value==7
assert official["Annexure L"]["J6"].value==2
assert official["Annexure N"]["B6"].value==5
assert official["Annexure N"]["K6"].value==0
assert official["Annexure O"]["B6"].value is None
assert official["Annexure P"]["B6"].value==4
assert official["Annexure P"]["C6"].value==2
q=official["Annexure Q"]
assert "B4:H4" in [str(m) for m in q.merged_cells.ranges]
assert q["B4"].value=="Karnataka"
assert q["B6"].value==7 and q["F6"].value==0 and q["G6"].value==2
assert q["C6"].value is None and q["H6"].value==9 and q["H7"].value is None
assert official["Annexure R"]["J5"].value.endswith("2nd MACP (9)")
assert official["Annexure R"]["K5"].value.endswith("3rd MACP (10)")
print("Official consolidated workbook: all 32/18/11/2/7/12 numbered headings, 25 pay-level rows, totals and blank cells verified.")

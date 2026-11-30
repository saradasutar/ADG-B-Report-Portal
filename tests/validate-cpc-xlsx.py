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

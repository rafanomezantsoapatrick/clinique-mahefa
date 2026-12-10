from docx import Document
from docx.shared import Pt, RGBColor, Cm
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.table import WD_ALIGN_VERTICAL
from docx.oxml.ns import qn
from docx.oxml import OxmlElement

doc = Document()

# Styles
style = doc.styles['Normal']
style.font.name = 'Times New Roman'
style.font.size = Pt(12)

# ============ PAGE DE GARDE ============

# Tableau invisible pour les logos
table = doc.add_table(rows=1, cols=2)
table.autofit = False
table.allow_autofit = False
table.alignment = WD_ALIGN_PARAGRAPH.CENTER

cell_left = table.cell(0, 0)
cell_right = table.cell(0, 1)

# Logo AKAMASOA (gauche)
p = cell_left.paragraphs[0]
p.alignment = WD_ALIGN_PARAGRAPH.LEFT
try:
    run = p.add_run()
    run.add_picture('logo.png', width=Cm(3))
except:
    pass

# Logo Université (droite)
p = cell_right.paragraphs[0]
p.alignment = WD_ALIGN_PARAGRAPH.RIGHT
try:
    run = p.add_run()
    
except:
    pass

# Texte centré sous les logos
p = doc.add_paragraph()
p.alignment = WD_ALIGN_PARAGRAPH.CENTER
run = p.add_run('ASSOCIATION HUMANITAIRE AKAMASOA')
run.bold = True
run.font.size = Pt(10)

p = doc.add_paragraph()
p.alignment = WD_ALIGN_PARAGRAPH.CENTER
run = p.add_run("Reconnue d'utilité publique par décret n°2004-104 du 03 février 2004")
run.font.size = Pt(8)

p = doc.add_paragraph()
p.alignment = WD_ALIGN_PARAGRAPH.CENTER
run = p.add_run('UNIVERSITÉ SAINT VINCENT DE PAUL AKAMASOA')
run.bold = True
run.font.size = Pt(11)

p = doc.add_paragraph()
p.alignment = WD_ALIGN_PARAGRAPH.CENTER
run = p.add_run('(U.S.V.P.A)')
run.font.size = Pt(9)

doc.add_paragraph()
doc.add_paragraph()

# Mention
p = doc.add_paragraph()
p.alignment = WD_ALIGN_PARAGRAPH.CENTER
run = p.add_run('MINI MÉMOIRE SEMESTRIEL III')
run.bold = True
run.font.size = Pt(16)
run.font.color.rgb = RGBColor(0, 0, 0)

# Mention Technologie
p = doc.add_paragraph()
p.alignment = WD_ALIGN_PARAGRAPH.CENTER
run = p.add_run('Mention : Technologie Informatique')
run.font.size = Pt(11)

doc.add_paragraph()
doc.add_paragraph()

# Titre du mémoire
p = doc.add_paragraph()
p.alignment = WD_ALIGN_PARAGRAPH.CENTER
run = p.add_run("CONCEPTION ET RÉALISATION D'UNE APPLICATION WEB POUR LA GESTION D'UN CABINET DENTAIRE AVEC ASSISTANT IA")
run.bold = True
run.font.size = Pt(14)
run.font.color.rgb = RGBColor(28, 107, 85)

doc.add_paragraph()
doc.add_paragraph()
doc.add_paragraph()

# Présenté par
p = doc.add_paragraph()
p.alignment = WD_ALIGN_PARAGRAPH.LEFT
run = p.add_run('Présenté par : RAFANOMEZANTSOA Jean Patrick')
run.font.size = Pt(11)

p = doc.add_paragraph()
p.alignment = WD_ALIGN_PARAGRAPH.LEFT
run = p.add_run('Filière : Informatique')
run.font.size = Pt(11)

p = doc.add_paragraph()
p.alignment = WD_ALIGN_PARAGRAPH.LEFT
run = p.add_run('Section : I.G.-I.S.')
run.font.size = Pt(11)

doc.add_paragraph()
doc.add_paragraph()

# Année universitaire
p = doc.add_paragraph()
p.alignment = WD_ALIGN_PARAGRAPH.CENTER
run = p.add_run('Année Universitaire : 2026-2027')
run.bold = True
run.font.size = Pt(11)

doc.add_page_break()

# ============ SOMMAIRE ============
doc.add_heading('Sommaire', level=1)
for item in [
    '1. Introduction',
    '2. Méthodes',
    '3. Résultats',
    '4. Discussion',
    '5. Bibliographie',
    '6. Annexes'
]:
    doc.add_paragraph(item)
doc.add_page_break()

# ============ 1. INTRODUCTION ============
doc.add_heading('1. Introduction', level=1)
# ... (le reste du mémoire comme avant)

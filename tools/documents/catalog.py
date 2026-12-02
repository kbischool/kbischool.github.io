"""
Which school documents are published on the public website, and how they are described.

Only documents meant for prospective parents, parents and pupils belong here.
NEVER add staff, finance, HR, interview, disciplinary, management or personal-record
documents (payslips, debtors register, marking guides, appraisal forms, report cards...).
"""

CATEGORIES = [
    ("admissions", "Admission and school profile", "Everything a family needs to know about KBI Schools and how to apply."),
    ("fees", "Fees", "The fee schedule for the current term."),
    ("forms", "Forms for parents", "Print, complete and return these to the school office. Word copies are provided so you can type before printing."),
    ("policies", "Policies, handbooks and safety", "How the school keeps pupils safe and what we expect from pupils, parents and the community."),
]

# folder shortcuts (relative to the folder that holds the unzipped document package)
A01 = "docs_a/01_School_Profile_and_Admissions"
A03 = "docs_a/03_Parent_Communication_and_Forms"
A04 = "docs_a/04_Safety_Security_and_Welfare"
B08 = "docs_b/08_Policies_Handbooks_and_Governance"

# kind: "doc" (Word source), "slides" (PowerPoint source), "fees" (generated from the invoice workbook)
# word: also publish the editable .docx (forms only)
DOCS = [
    # ---- Admission and school profile
    dict(id="school-prospectus", cat="admissions", kind="doc", src=f"{A01}/School_Prospectus.docx", title="School Prospectus 2026/2027",
         desc="A full introduction to the school: its sections, facilities, values and programmes.", who="Prospective parents"),
    dict(id="school-brochure", cat="admissions", kind="slides", src=f"{A01}/School_Brochure.pptx", title="School Brochure",
         desc="The eight-slide brochure: welcome, vision and mission, programmes and how to reach us.", who="Prospective parents"),
    dict(id="why-choose-us", cat="admissions", kind="slides", src=f"{A01}/Why_Choose_Us_Flyer.pptx", title="Why Choose KBI Schools? (flyer)",
         desc="A one-page summary of why families choose KBI Schools.", who="Prospective parents"),
    dict(id="admission-welcome-pack", cat="admissions", kind="doc", src=f"{A01}/Admission_Welcome_Pack.docx", title="Admission Welcome Pack",
         desc="Our policies explained for new families: fees, attendance, uniforms and discipline.", who="New parents"),
    dict(id="admission-form", cat="admissions", kind="doc", word=True, src=f"{A01}/Admission_Form.docx", title="Admission Form",
         desc="Application form for a new pupil. Complete it in block capitals and return it with the documents it lists.", who="Prospective parents"),
    dict(id="parent-school-agreement", cat="admissions", kind="doc", word=True, src=f"{A01}/Parent_and_School_Agreement.docx", title="Parent and School Agreement",
         desc="The promises the school and parents make to each other, signed on admission.", who="New parents"),

    # ---- Fees (generated)
    dict(id="school-fees", cat="fees", kind="fees", src="docs_a/02_Fees_and_Finance/Invoice_Fee_Breakdown_2026-2027.xlsx", title="School fees, First Term 2026/2027",
         desc="Class-by-class fees, school store items and optional services for every class from Crèche to SSS3.", who="Parents"),

    # ---- Forms for parents
    dict(id="student-details-update-form", cat="forms", kind="doc", word=True, src=f"{A03}/Student_Details_Update_Form.docx", title="Student Details Update Form",
         desc="A yearly update of your child's and your family's details.", who="Parents"),
    dict(id="student-medical-health-record-form", cat="forms", kind="doc", word=True, src=f"{A03}/Student_Medical_Health_Record_Form.docx", title="Student Medical and Health Record Form",
         desc="Health information and emergency consent for your child.", who="Parents"),
    dict(id="authorised-pickup-form", cat="forms", kind="doc", word=True, src=f"{A04}/Authorised_Pick-up_Form.docx", title="Authorised Pick-up Form",
         desc="Names the people who are allowed to collect your child.", who="Parents"),
    dict(id="absence-early-dismissal-form", cat="forms", kind="doc", word=True, src=f"{A03}/Pupil_Absence_and_Early_Dismissal_Form.docx", title="Pupil Absence and Early Dismissal Form",
         desc="A written request for your child to be absent or collected early.", who="Parents"),
    dict(id="excursion-media-consent-form", cat="forms", kind="doc", word=True, src=f"{A03}/Excursion_and_Media_Consent_Form.docx", title="Excursion and Media Consent Form",
         desc="Consent for an excursion and for photographs of your child.", who="Parents"),
    dict(id="extra-lessons-consent", cat="forms", kind="doc", word=True, src=f"{A03}/Consent_for_Extra_Lessons.docx", title="Consent for Extra Lessons",
         desc="Consent for after-school or extra lessons.", who="Parents"),
    dict(id="medication-consent-form", cat="forms", kind="doc", word=True, src=f"{A03}/Medication_Administration_Consent_Form.docx", title="Medication Administration Consent Form",
         desc="Consent for the school to give your child medicine, with a log of each dose.", who="Parents"),
    dict(id="school-transport-form", cat="forms", kind="doc", word=True, src=f"{A03}/School_Transport_Registration_and_Agreement.docx", title="School Transport Registration and Agreement",
         desc="Register your child for the school bus.", who="Parents"),
    dict(id="withdrawal-transfer-form", cat="forms", kind="doc", word=True, src=f"{A03}/Student_Withdrawal_and_Transfer_Request_Form.docx", title="Student Withdrawal and Transfer Request Form",
         desc="Request to withdraw or transfer a pupil, with the clearance steps.", who="Parents"),
    dict(id="parent-complaint-form", cat="forms", kind="doc", word=True, src=f"{A03}/Parent_Complaint_Form.docx", title="Parent Complaint Form",
         desc="Put a concern in writing. Every written complaint is read and answered.", who="Parents"),
    dict(id="parents-feedback-form", cat="forms", kind="doc", word=True, src=f"{A03}/Parents_Feedback_Form.docx", title="Parents Feedback Form",
         desc="An anonymous form for your views on the school each term.", who="Parents"),

    # ---- Policies, handbooks and safety
    dict(id="student-handbook", cat="policies", kind="doc", src=f"{B08}/Student_Handbook_and_Code_of_Conduct.docx", title="Student Handbook and Code of Conduct",
         desc="School hours, uniform, conduct and the pledge every pupil makes.", who="Pupils and parents"),
    dict(id="anti-bullying-policy", cat="policies", kind="doc", src=f"{B08}/Anti-Bullying_Policy.docx", title="Anti-Bullying Policy",
         desc="What counts as bullying, how to report it and how the school responds.", who="Pupils and parents"),
    dict(id="ict-acceptable-use-policy", cat="policies", kind="doc", src=f"{B08}/ICT_Acceptable_Use_and_Online_Safety_Policy.docx", title="ICT Acceptable Use and Online Safety Policy",
         desc="Safe and responsible use of computers and the internet.", who="Pupils and parents"),
    dict(id="data-protection-policy", cat="policies", kind="doc", src=f"{B08}/Data_Protection_and_Privacy_Policy.docx", title="Data Protection and Privacy Policy",
         desc="How information about pupils, parents and staff is collected, used and protected.", who="Everyone"),
    dict(id="child-protection-policy", cat="policies", kind="doc", src=f"{A04}/Child_Protection_and_Safeguarding_Policy.docx", title="Child Protection and Safeguarding Policy",
         desc="The safeguarding rules that apply to everyone in the school.", who="Everyone"),
    dict(id="security-advisory-parents", cat="policies", kind="doc", src=f"{A04}/Security_Advisory_Parents_and_Guardians.docx", title="Security Advisory: Parents and Guardians",
         desc="Safety guidance and pick-up rules for parents and guardians.", who="Parents"),
    dict(id="security-advisory-students", cat="policies", kind="doc", src=f"{A04}/Security_Advisory_Students_and_Pupils.docx", title="Security Advisory: Students and Pupils",
         desc="Child-friendly safety rules for pupils.", who="Pupils"),
    dict(id="security-advisory-community", cat="policies", kind="doc", src=f"{A04}/Security_Advisory_General_Community.docx", title="Security Advisory: General Community",
         desc="Safety guidance for the wider school community.", who="Everyone"),
    dict(id="whatsapp-group-rules", cat="policies", kind="doc", src=f"{A03}/WhatsApp_Group_Rules.docx", title="WhatsApp Group Rules",
         desc="The rules for the parents' WhatsApp group.", who="Parents"),
]

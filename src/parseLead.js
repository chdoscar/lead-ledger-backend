// Turns a raw email body into a lead object.
//
// IMPORTANT: these emails (Duit Buddy / DirectPinjam, both EN and BM
// versions) frequently arrive with NO real line breaks between fields —
// the whole thing lands as one long paragraph. So instead of splitting by
// "\n" and matching line-by-line (which breaks completely when there are
// no newlines), this scans the raw text for each KNOWN label and captures
// everything up to the *next* known label (or a terminator like "---" or
// "Date:"). That works correctly whether or not real line breaks exist,
// and in whichever language (English or Bahasa Malaysia) the form used.

function cleanNumber(v) {
  if (!v) return null;
  const digits = v.replace(/[^\d.]/g, "");
  return digits ? digits : null;
}

function escapeRegExp(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

// Every label variant we know about, across both languages. Longer / more
// specific labels are listed first within each field so e.g. "Jumlah
// Pinjaman (MYR)" is tried before the shorter "Jumlah Pinjaman".
const FIELD_LABELS = {
  loan_type: ["Loan Type", "Jenis Pinjaman"],
  employment_type: ["Employment Type", "Jenis Pekerjaan"],
  name: ["Full Name", "Name", "Nama"],
  phone: ["Phone Number", "Contact Number", "Phone", "Nombor Telefon", "No Telefon"],
  job_title: ["Job Title", "Occupation", "Position", "Jawatan"],
  email: ["Email Address", "Email", "Alamat E-mel", "Alamat Emel", "E-mel"],
  loan_amount: ["Loan Amount (MYR)", "Loan Amount", "Jumlah Pinjaman (MYR)", "Jumlah Pinjaman", "Amount"],
  net_salary: ["Salary Amount (MYR)", "Salary Amount", "Net Salary", "Jumlah Gaji (MYR)", "Jumlah Gaji", "Salary", "Gaji"],
  location: ["Location", "State", "City", "Lokasi"],
  salary_through: ["Salary Through", "Salary Paid Via", "Salary Method", "Gaji Dibayar Melalui"],
};

// One flat list of every label variant, longest first, used to build the
// "stop capturing here" lookahead so a value doesn't swallow the next field.
const ALL_LABELS = Object.values(FIELD_LABELS)
  .flat()
  .sort((a, b) => b.length - a.length)
  .map(escapeRegExp);

const STOP_PATTERN = `(?:${ALL_LABELS.join("|")})(?:\\s*\\([^)]{0,60}\\))?\\s*:|---|Date\\s*:`;

function extractField(text, labels) {
  for (const label of labels) {
    const re = new RegExp(
      `${escapeRegExp(label)}(?:\\s*\\([^)]{0,60}\\))?\\s*:\\s*(.*?)\\s*(?=${STOP_PATTERN}|$)`,
      "is"
    );
    const match = text.match(re);
    if (match && match[1].trim()) return match[1].trim();
  }
  return "";
}

export function parseLeadFromEmail({ subject = "", plain = "", html = "" }) {
  const text = plain || html.replace(/<[^>]+>/g, " ");

  const get = (key) => extractField(text, FIELD_LABELS[key]);

  return {
    loan_type: get("loan_type") || subject.slice(0, 60),
    employment_type: get("employment_type"),
    name: get("name"),
    phone: get("phone"),
    job_title: get("job_title"),
    email: get("email"),
    loan_amount: cleanNumber(get("loan_amount")),
    net_salary: cleanNumber(get("net_salary")),
    location: get("location"),
    salary_through: get("salary_through"),
  };
}

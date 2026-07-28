// Turns a raw email body into a lead object. Duit Buddy / DirectPinjam (and
// likely other sites on the same lead-gen platform) send in a consistent
// "Label: Value" line format — but the labels can be in English OR Bahasa
// Malaysia depending on which version of the form the applicant used, e.g.:
//
//   English:  Loan Type: Personal Loan          Name: ...      Phone Number: ...
//   Malay:    Jenis Pinjaman: Pinjaman Peribadi  Nama: ...      Nombor Telefon: ...
//
// This parses either language generically by line, rather than assuming a
// fixed field order or a single language.

function cleanNumber(v) {
  if (!v) return null;
  const digits = v.replace(/[^\d.]/g, "");
  return digits ? digits : null;
 }

function parseLabelValueLines(text) {
  const fields = {};
  const lines = text.split("\n");
  for (const line of lines) {
    // Labels can run long in Malay (e.g. "Gaji Dibayar Melalui ( Hanya bank
    // diterima )"), so this allows a generous length instead of the tighter
    // limit used before.
    const match = line.match(/^\s*([A-Za-z][A-Za-z /()]{1,80}?)\s*:\s*(.+?)\s*$/);
    if (!match) continue;
    const label = match[1].trim().toLowerCase();
    const value = match[2].trim();
    if (value) fields[label] = value;
  }
  return fields;
}

export function parseLeadFromEmail({ subject = "", plain = "", html = "" }) {
  const text = plain || html.replace(/<[^>]+>/g, " ");
  const f = parseLabelValueLines(text);

  // Looks for an exact label match first, then falls back to a "starts
  // with" match — needed for labels like the Malay salary-through one that
  // has extra parenthetical text tacked on after the core label.
  const get = (...labels) => {
    for (const l of labels) {
      if (f[l]) return f[l];
    }
    for (const l of labels) {
      const key = Object.keys(f).find((k) => k.startsWith(l));
      if (key) return f[key];
    }
    return "";
  };

  return {
    loan_type: get("loan type", "jenis pinjaman") || subject.slice(0, 60),
    phone: get("phone number", "phone", "contact number", "nombor telefon", "no telefon"),
    email: get("email address", "email", "alamat e-mel", "alamat emel", "e-mel"),
    name: get("name", "full name", "nama"),
    job_title: get("job title", "occupation", "position", "jawatan"),
    location: get("location", "state", "city", "lokasi"),
    net_salary: cleanNumber(get(
      "salary amount (myr)", "salary amount", "net salary", "salary",
      "jumlah gaji (myr)", "jumlah gaji", "gaji"
    )),
    loan_amount: cleanNumber(get(
      "loan amount (myr)", "loan amount", "amount",
      "jumlah pinjaman (myr)", "jumlah pinjaman"
    )),
    salary_through: get(
      "salary through", "salary paid via", "salary method",
      "gaji dibayar melalui"
    ),
    employment_type: get("employment type", "jenis pekerjaan"),
  };
}
// Turns a raw email body into a lead object. Both Duit Buddy and
// DirectPinjam (and likely other sites using the same lead-gen platform)
// send emails in a consistent "Label: Value" line format, e.g.:
//
//   Loan Type: Personal Loan
//   Employment Type: Private Sector
//   Name: Muhammad Zamri Ahmad Termizi
//   Phone Number: +60182706855
//   Job Title: Part Timer
//   Email Address: zamritermizi.mzat@gmail.com
//   Loan Amount (MYR): 2000
//   Salary Amount (MYR): 2000
//   Location: Selangor
//   Salary Through: Bank
//
// This parses that format generically instead of guessing with regexes,
// so it should keep working even if the exact wording shifts slightly.

function cleanNumber(v) {
  if (!v) return null;
  const digits = v.replace(/[^\d.]/g, "");
  return digits ? digits : null;
}

function parseLabelValueLines(text) {
  const fields = {};
  const lines = text.split("\n");
  for (const line of lines) {
    const match = line.match(/^\s*([A-Za-z][A-Za-z /()]{1,40}?)\s*:\s*(.+?)\s*$/);
    if (!match) continue;
    const label = match[1].trim().toLowerCase();
    const value = match[2].trim();
    if (value) fields[label] = value;
  }
  return fields;
}

export function parseLeadFromEmail({ subject = "", plain = "", html = "" }) {
  const text = plain || html.replace(/<[^>]+>/g, " ");

  // Primary strategy: Duit Buddy / DirectPinjam (and likely other sites on
  // the same lead-gen platform) always emit these fields in this exact
  // order. Matching them as one sequential pattern — where each value is
  // bounded by the *next* label, not by a newline — means this keeps
  // working correctly even when an email arrives with its line breaks
  // collapsed (which is what caused the whole email to get dumped into
  // "Loan Type" before this fix).
  const sequential = text.match(
    /Loan Type\s*:\s*(.*?)\s*Employment Type\s*:\s*(.*?)\s*Name\s*:\s*(.*?)\s*Phone Number\s*:\s*(.*?)\s*Job Title\s*:\s*(.*?)\s*Email Address\s*:\s*(.*?)\s*Loan Amount\s*\(MYR\)\s*:\s*(.*?)\s*Salary Amount\s*\(MYR\)\s*:\s*(.*?)\s*Location\s*:\s*(.*?)\s*Salary Through\s*:\s*(.*?)\s*(?:---|Date\s*:|$)/is
  );

  if (sequential) {
    const [, loanType, employmentType, name, phone, jobTitle, email, loanAmount, netSalary, location, salaryThrough] = sequential;
    return {
      loan_type: loanType.trim() || subject.slice(0, 60),
      employment_type: employmentType.trim(),
      name: name.trim(),
      phone: phone.trim(),
      job_title: jobTitle.trim(),
      email: email.trim(),
      loan_amount: cleanNumber(loanAmount),
      net_salary: cleanNumber(netSalary),
      location: location.trim(),
      salary_through: salaryThrough.trim(),
    };
  }

  // Fallback for other websites that don't match that exact field order —
  // generic per-line "Label: Value" parsing.
  const f = parseLabelValueLines(text);
  const get = (...labels) => {
    for (const l of labels) {
      if (f[l]) return f[l];
    }
    return "";
  };

  return {
    loan_type: get("loan type") || subject.slice(0, 60),
    phone: get("phone number", "phone", "contact number"),
    email: get("email address", "email"),
    name: get("name", "full name"),
    job_title: get("job title", "occupation", "position"),
    location: get("location", "state", "city"),
    net_salary: cleanNumber(get("salary amount (myr)", "salary amount", "net salary", "salary")),
    loan_amount: cleanNumber(get("loan amount (myr)", "loan amount", "amount")),
    salary_through: get("salary through", "salary paid via", "salary method"),
    employment_type: get("employment type"),
  };
}

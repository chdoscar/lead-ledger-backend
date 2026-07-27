// Turns a raw email body into a lead object. This mirrors the same
// pattern-matching used in the Lead Ledger frontend's "paste & extract"
// feature, just running automatically on the CloudMailin payload instead
// of on text you paste in by hand.
//
// Tweak the regexes here to match however your website's lead-notification
// emails are actually formatted — every lead-gen platform writes these
// slightly differently.

export function parseLeadFromEmail({ subject = "", plain = "", html = "" }) {
  const text = plain || html.replace(/<[^>]+>/g, " ");

  const phoneMatch = text.match(/(\+?6?0?1[0-9][\s-]?\d{3,4}[\s-]?\d{4})/);
  const emailMatch = text.match(/[\w.+-]+@[\w-]+\.[\w.-]+/);
  const salaryMatch = text.match(/(?:net\s*salary|salary|income)\D{0,6}(\d[\d,]{2,})/i);
  const loanAmtMatch = text.match(/(?:loan amount|amount|loan)\D{0,6}(\d[\d,]{3,})/i);
  const nameMatch = text.match(/(?:name)\s*[:\-]\s*([A-Za-z ,.'-]{2,40})/i);
  const typeMatch = text.match(/(?:loan type|type)\s*[:\-]\s*([A-Za-z /-]{2,40})/i);
  const locMatch = text.match(/(?:location|address|state|city)\s*[:\-]\s*([A-Za-z ,.'-]{2,40})/i);
  const jobMatch = text.match(/(?:job title|occupation|position|job)\s*[:\-]\s*([A-Za-z ,.'-]{2,40})/i);

  let guessedName = nameMatch ? nameMatch[1].trim() : "";
  if (!guessedName) {
    const firstLine = text
      .split("\n")
      .map((l) => l.trim())
      .find((l) => l && !/@|http|\d{3,}/.test(l));
    if (firstLine && firstLine.length < 40) guessedName = firstLine;
  }

  return {
    loan_type: typeMatch ? typeMatch[1].trim() : (subject || "").slice(0, 60),
    phone: phoneMatch ? phoneMatch[1].trim() : "",
    email: emailMatch ? emailMatch[0].trim() : "",
    name: guessedName,
    job_title: jobMatch ? jobMatch[1].trim() : "",
    location: locMatch ? locMatch[1].trim() : "",
    net_salary: salaryMatch ? salaryMatch[1].replace(/,/g, "") : null,
    loan_amount: loanAmtMatch ? loanAmtMatch[1].replace(/,/g, "") : null,
  };
}

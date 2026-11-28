SSRO.ready(() => {});
const form = document.getElementById("enquiryForm"), result = document.getElementById("result");
form.addEventListener("submit", async e => {
  e.preventDefault();
  const btn = form.querySelector("button[type=submit]"); btn.disabled = true;
  result.textContent = "Sending..."; result.className = "";
  const v = id => document.getElementById(id).value;
  try {
    const r = await fetch("/api/enquiry", { method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ name: v("name"), phone: v("phone-field"), email: v("email-field"), location: v("location"), service: v("service"), message: v("message"), website: form.website.value }) });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) throw Error(d.error || "Unable to send");
    result.textContent = "✓ Thank you. Your service request has been received. We will contact you shortly."; result.className = "success"; form.reset();
  } catch (err) { result.textContent = "Unable to submit right now. Please call us directly."; result.className = "error"; console.error(err); }
  btn.disabled = false;
});

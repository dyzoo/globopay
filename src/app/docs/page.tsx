import { Nav, Footer } from "@/components/site";
import Link from "next/link";
import { getSessionUser } from "@/lib/auth";

function Code({ children }: { children: string }) {
  return <pre className="code-block" style={{margin:"12px 0 0"}}><code>{children}</code></pre>;
}

export default async function DocsPage() {
  const user = await getSessionUser();
  const dashboardHref = user ? (user.role === "admin" ? "/admin" : "/dashboard") : null;
  return (
    <>
      <Nav />
      <main>
        <section style={{padding:"56px 0 24px", borderBottom:"1px solid var(--line)", background:"radial-gradient(ellipse 60% 60% at 20% 0%, #163d33 0%, transparent 70%)"}}>
          <div className="container">
            <p className="section-label">Developers</p>
            <h1 style={{fontFamily:"var(--font-display), ui-serif, Georgia, serif", fontSize:"clamp(36px,5vw,58px)", margin:"0 0 16px", fontWeight:600, letterSpacing:"-0.02em"}}>GloboPay API</h1>
            <p className="section-lead" style={{maxWidth:720}}>Accept mobile money payments and send payouts with a simple REST API. All requests and responses are JSON. API keys are available in your dashboard after your business is approved.</p>
            <div style={{display:"flex", gap:12, flexWrap:"wrap"}}>
              {dashboardHref ? <Link href={dashboardHref} className="btn btn-primary">Dashboard</Link> : <Link href="/register" className="btn btn-primary">Get API keys</Link>}
              <a href="#collect" className="btn btn-outline">Jump to reference</a>
            </div>
          </div>
        </section>

        <section className="section" style={{paddingTop:40}}>
          <div className="container docs-layout">
            <aside className="docs-aside">
              <div className="card" style={{padding:18}}>
                <div style={{fontSize:12, fontWeight:700, color:"var(--muted)", textTransform:"uppercase", letterSpacing:".08em", marginBottom:12}}>On this page</div>
                <nav className="docs-nav">
                  {[
                    ["Introduction","#intro"],
                    ["Authentication","#auth"],
                    ["Create collection","#collect"],
                    ["Check payment status","#status"],
                    ["List transactions","#transactions"],
                    ["Send money (payout)","#disburse"],
                    ["Payout status","#disburse-status"],
                    ["Balance","#balance"],
                    ["Webhooks","#webhooks"],
                    ["Errors","#errors"],
                  ].map(([l,h]) => <a key={h} href={h} className="muted" style={{padding:"6px 0"}}>{l}</a>)}
                </nav>
              </div>
            </aside>

            <div style={{minWidth:0, display:"flex", flexDirection:"column", gap:28}}>
              <DocBlock id="intro" title="Introduction">
                <p className="muted" style={{lineHeight:1.8, margin:0}}>Base URL for all API endpoints:</p>
                <Code>{`https://your-domain.com/api/v1`}</Code>
                <ul className="muted" style={{lineHeight:1.9, margin:"16px 0 0", paddingLeft:18}}>
                  <li>All requests and responses use JSON (<code>Content-Type: application/json</code>).</li>
                  <li>Amounts are whole numbers in <strong style={{color:"var(--text)"}}>TZS</strong> (no decimals).</li>
                  <li>Use your live key (<code>gp_live_...</code>) from the dashboard. Keep it on your server only.</li>
                  <li>Collection fees (percentage + flat amount, set by GloboPay) are deducted from each successful payment and the net amount is credited to your balance.</li>
                </ul>
              </DocBlock>

              <DocBlock id="auth" title="Authentication">
                <p className="muted" style={{lineHeight:1.8, margin:0}}>Send your API key as a Bearer token in the <code>Authorization</code> header.</p>
                <Code>{`Authorization: Bearer gp_live_xxxxxxxxxxxxxxxxxxxxx`}</Code>
                <p className="muted" style={{lineHeight:1.8, margin:"14px 0 0"}}>Never expose your secret key in frontend/mobile code or public repos.</p>
              </DocBlock>

              <DocBlock id="collect" title="POST /collect">
                <p className="muted" style={{lineHeight:1.8, margin:0}}>Send a mobile money payment request (USSD push) to a customer&apos;s phone. <strong style={{color:"var(--text)"}}>Idempotency-Key</strong> header is required to prevent duplicate charges.</p>
                <Code>{`curl -X POST https://your-domain.com/api/v1/collect \\
  -H "Authorization: Bearer $GLOBOPAY_API_KEY" \\
  -H "Content-Type: application/json" \\
  -H "Idempotency-Key: order-1042" \\
  -d '{
    "amount": 25000,
    "phone": "255712345678",
    "customer_name": "Asha Juma",
    "customer_email": "asha@example.com",
    "merchant_reference": "order-1042",
    "description": "Payment for order #1042"
  }'`}</Code>
                <h4 style={{margin:"18px 0 8px"}}>Body parameters</h4>
                <ParamTable rows={[
                  ["amount","integer","Required. 100 – 50,000,000 (TZS)."],
                  ["phone","string","Required. Tanzanian number (2557XXXXXXXX or 07XXXXXXXX)."],
                  ["customer_name","string","Required. Customer name."],
                  ["customer_email","string","Optional. Customer email."],
                  ["merchant_reference","string","Optional. Your internal reference."],
                  ["description","string","Optional. Short description."],
                ]} />
                <h4 style={{margin:"18px 0 8px"}}>Response (202)</h4>
                <Code>{`{
  "status": "success",
  "message": "Payment request sent to the customer. Await confirmation.",
  "data": {
    "reference": "GP-20261209-A1B2C3",
    "merchant_reference": "order-1042",
    "status": "pending",
    "amount": 25000,
    "fee": 500,
    "net_amount": 24500,
    "currency": "TZS",
    "phone": "25571****678",
    "provider": "GloboPay/Settlo"
  }
}`}</Code>
                <p className="muted" style={{fontSize:14, lineHeight:1.8, margin:"14px 0 0"}}><strong style={{color:"#fcd34d"}}>Important:</strong> A 202 response means the request was accepted, not that payment is complete. Confirm final status via webhook or the status endpoint.</p>
              </DocBlock>

              <DocBlock id="status" title="POST /status">
                <p className="muted" style={{lineHeight:1.8, margin:0}}>Check the latest status of a collection by its GloboPay reference or your merchant reference.</p>
                <Code>{`curl -X POST https://your-domain.com/api/v1/status \\
  -H "Authorization: Bearer $GLOBOPAY_API_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{ "reference": "GP-20261209-A1B2C3" }'`}</Code>
              </DocBlock>

              <DocBlock id="transactions" title="GET /transactions">
                <p className="muted" style={{lineHeight:1.8, margin:0}}>List recent transactions for your account. Supports <code>status</code>, <code>type</code> (<code>collection</code> or <code>payout</code>), <code>limit</code> (1-100) and <code>offset</code> query params. Returns <code>meta</code> with <code>limit</code>, <code>offset</code>, and <code>total</code>.</p>
                <Code>{`curl "https://your-domain.com/api/v1/transactions?status=success&limit=20" \\
  -H "Authorization: Bearer $GLOBOPAY_API_KEY"`}</Code>
              </DocBlock>

              <DocBlock id="disburse" title="POST /disburse">
                <p className="muted" style={{lineHeight:1.8, margin:0}}>Send money from your GloboPay balance to a mobile money wallet. <strong style={{color:"var(--text)"}}>Idempotency-Key</strong> header is required.</p>
                <Code>{`curl -X POST https://your-domain.com/api/v1/disburse \\
  -H "Authorization: Bearer $GLOBOPAY_API_KEY" \\
  -H "Content-Type: application/json" \\
  -H "Idempotency-Key: payout-5521" \\
  -d '{
    "amount": 20000,
    "phone": "255712345678",
    "recipient_name": "Asha Juma",
    "merchant_reference": "payout-5521",
    "note": "Supplier payout"
  }'`}</Code>
                <p className="muted" style={{fontSize:14, lineHeight:1.8, margin:"14px 0 0"}}>Payout fee is charged on top of the payout amount (total deducted from your balance = <code>amount + fee</code>). Minimum amount is 1,000 TZS. Fee rates are configured by GloboPay; current rate is shown in your dashboard on the Payouts page.</p>
              </DocBlock>

              <DocBlock id="disburse-status" title="POST /disbursements/status">
                <p className="muted" style={{lineHeight:1.8, margin:0}}>Check the latest status of a payout by reference or merchant reference.</p>
                <Code>{`curl -X POST https://your-domain.com/api/v1/disbursements/status \\
  -H "Authorization: Bearer $GLOBOPAY_API_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{ "reference": "payout-5521" }'`}</Code>
              </DocBlock>

              <DocBlock id="balance" title="GET /balance">
                <p className="muted" style={{lineHeight:1.8, margin:0}}>Retrieve your available and pending balance.</p>
                <Code>{`curl https://your-domain.com/api/v1/balance \\
  -H "Authorization: Bearer $GLOBOPAY_API_KEY"`}</Code>
                <Code>{`{
  "status": "success",
  "data": {
    "currency": "TZS",
    "available": 150000,
    "pending_settlement": 25000,
    "total_collected": 175000
  }
}`}</Code>
              </DocBlock>

              <DocBlock id="webhooks" title="Webhooks">
                <p className="muted" style={{lineHeight:1.8, margin:0}}>GloboPay notifies your server when a transaction or payout status changes. Set your endpoint URL and webhook secret in <strong style={{color:"var(--text)"}}>Dashboard → Developers</strong>. Verify the <code>X-GloboPay-Signature</code> header with your secret: compute <code>{'HMAC-SHA256(secret, "<t>.<body>")'}</code>.</p>
                <Code>{`POST https://your-domain.co.tz/webhooks/globopay
Content-Type: application/json
X-GloboPay-Signature: t=1731405600,v1=<hmac-sha256-hex>

{
  "id": "uuid",
  "event": "payment.updated",
  "created_at": "2026-12-09T10:00:00.000Z",
  "data": {
    "reference": "GP-20261209-A1B2C3",
    "merchant_reference": "order-1042",
    "type": "collection",
    "status": "success",
    "amount": 25000,
    "fee": 500,
    "net_amount": 24500,
    "currency": "TZS"
  }
}`}</Code>
                <p className="muted" style={{fontSize:14, lineHeight:1.8, margin:"14px 0 0"}}>Events: <code>payment.updated</code>, <code>payout.updated</code>. Always verify the signature and confirm the final status via <code>/api/v1/status</code> or <code>/api/v1/disbursements/status</code> before delivering goods or services.</p>
              </DocBlock>

              <DocBlock id="errors" title="Errors">
                <p className="muted" style={{lineHeight:1.8, margin:0}}>Errors return a JSON body with <code>status</code>, <code>code</code>, and <code>message</code>.</p>
                <Code>{`{
  "status": "error",
  "code": "INVALID_API_KEY",
  "message": "Invalid or revoked API key."
}`}</Code>
                <div className="table-wrap" style={{marginTop:14}}>
                  <table>
                    <thead><tr><th>HTTP</th><th>Code</th><th>Meaning</th></tr></thead>
                    <tbody>
                      <tr><td>400</td><td>INVALID_REQUEST / INVALID_AMOUNT</td><td>Missing or invalid parameters</td></tr>
                      <tr><td>401</td><td>UNAUTHORIZED</td><td>Missing, invalid, or revoked API key</td></tr>
                      <tr><td>402</td><td>INSUFFICIENT_BALANCE</td><td>Not enough balance for payout</td></tr>
                      <tr><td>403</td><td>FORBIDDEN</td><td>Merchant not approved</td></tr>
                      <tr><td>404</td><td>PAYMENT_NOT_FOUND / DISBURSEMENT_NOT_FOUND</td><td>Reference not found</td></tr>
                      <tr><td>400</td><td>IDEMPOTENCY_KEY_REQUIRED</td><td>Missing Idempotency-Key header</td></tr>
                      <tr><td>502</td><td>PROVIDER_ERROR</td><td>Upstream payment provider unavailable</td></tr>
                    </tbody>
                  </table>
                </div>
              </DocBlock>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}

function DocBlock({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <div id={id} className="card" style={{padding:28, scrollMarginTop:90}}>
      <h2 style={{fontSize:24, fontWeight:800, margin:"0 0 12px", letterSpacing:"-0.01em"}}>{title}</h2>
      {children}
    </div>
  );
}

function ParamTable({ rows }: { rows: [string,string,string][] }) {
  return (
    <div className="table-wrap">
      <table>
        <thead><tr><th>Field</th><th>Type</th><th>Description</th></tr></thead>
        <tbody>
          {rows.map(r => <tr key={r[0]}><td><code>{r[0]}</code></td><td className="muted">{r[1]}</td><td className="muted">{r[2]}</td></tr>)}
        </tbody>
      </table>
    </div>
  );
}

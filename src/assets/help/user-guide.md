# User guide

## Welcome

Office Flow is your firm's back office: clients and the services you deliver to them, invoices and receipts, proposals and leads, staff leave and schedules, all in one place. Open it in a web browser at the address your firm gave you, and sign in with your work email and password.

What you see depends on your role. Your administrator sets it.

| Role | Typically works on |
| --- | --- |
| Super admin | Everything, including Settings → Branding, users and integrations |
| Admin | Clients, services, invoices, schedules, HR and marketing |
| Accounting admin | Invoices, receipts, credit notes and Tally |
| PRO admin | Government services and client paperwork |
| Review admin | Services waiting for review |
| HR & marketing admin, marketing admin | Leads, proposals, campaigns, and (HR & marketing) leave and payroll |
| Employee | Their own clients, services, schedule and leave requests |
| Restricted admin, restricted employee | A narrower version of the admin or employee menu |
| Consultant | Work shared with outside consultancies |

If a page you need is missing from your menu, ask your administrator to check your role.

## Getting around

- **Sidebar:** the menu on the left lists every area you can use. Click the arrow at its foot to collapse it to icons.
- **Home:** your dashboard, with what needs attention today.
- **Search:** the search box at the top jumps straight to a page by name.
- **Notifications:** the bell at the top shows updates such as an approved leave or a service sent for review. Allow notifications when the browser asks, and they also pop up while Office Flow is closed.
- **Lists remember where you were:** open a client from a list, go back, and the list keeps your filters and position.

## Clients and services

A **client** is a company your firm works for. A **service** is one piece of work for that client, such as an audit, a VAT return or a renewal.

- **Clients & Services → Clients** lists every client. Open one to see its details, documents, contacts and services.
- **Services** lists all services across clients. Use the filters at the top to narrow it down.
- **Generate Services** creates recurring services in bulk.
- **Service Analytics** shows workload and progress per employee.

**Service types and categories (admins).** Settings → Services holds the kinds of service your firm offers, grouped into categories shown as tabs. Every service type belongs to a category, so a new installation starts here:

1. Click **Add category**, type a name (for example *Audit* or *VAT*) and press **Create**.
2. With that category's tab selected, click **Add** and fill in the service name, period and statuses.
3. To rename the selected category, use the pencil beside the service count. The bin deletes it, but only once it has no services left.

**Reports on a service.** Open the service and go to its Reports tab.

1. Drag a file onto the upload area, or click to choose one. Edit the description if needed, then upload.
2. Use the download icon to open a report, and the bin icon to delete it.
3. On Financial Audit services, the send icon emails the report to the client. The client's email is filled in; add more addresses or a CC, separated by commas, then press **Send email**.

**Comments.** Each service has a comment thread for notes between colleagues. People involved are notified when you post.

## Invoices, receipts and proposals

Everything under **Invoices** follows the money from finished work to payment.

| Page | Use it to |
| --- | --- |
| Dashboard | See totals invoiced, collected and outstanding |
| Pending Invoicing | Find services that are done but not yet invoiced |
| All | Search every invoice, open one, download its PDF or email it |
| Pending Collection | Chase invoices that are not yet paid |
| Receipt Generation | Record a payment and issue a receipt |
| Credit Notes | Issue a credit note against an invoice |
| Invoice Edit Requests | Ask for, or approve, a change to an issued invoice |

PDFs carry your firm's logo, address, bank details and stamp from the Branding settings. A receipt carries the signature of the person who issued it. If that person has no signature on file, the line is left blank for signing by hand.

**Proposals** live under Marketing. Create one from a lead, choose the services and fees, then download it as PDF or Word, or email it. **Pending Proposals** lists the ones waiting for a decision.

## Leads and marketing

- **Leads** holds prospective clients. Add a lead, record calls and notes, and send it a questionnaire. The lead answers through a public link without signing in, and you are notified when they do.
- **Proposals** turns a lead's needs into a priced offer (see the section above).
- **Campaigns** groups leads for a mailing or a follow-up push.
- **Leads Discovery** finds businesses to approach by searching public listings. It appears only when your firm has turned AI on.
- **Dashboard** shows how leads move from first contact to signed client.

## HR and schedules

**For everyone**

- **HR → Request Leave:** choose the leave type and dates, then submit. You are notified when it is approved or rejected.
- **HR → Resignation:** submit a resignation request.
- **Schedule → Today's Schedule:** what you are booked on today. Log your work against it as you go.

**For HR and admins**

- **Leave Requests:** approve or reject requests.
- **Leave Overview** and **Leave Summary:** who is off when, and how much leave each person has left.
- **Payroll:** monthly pay runs.
- **Holidays:** public holidays, which are left out of leave counts.
- **Schedule → Manage** and **Availability Overview:** plan who works on which client, and see who is free.

## Settings for super admins

Settings → Branding controls how Office Flow looks and how it sends email. Changes apply as soon as you save.

**General, contact and bank.** Your firm's name, theme colour, logos, address, tax number, contact details and bank account. These appear on every PDF and email. Anything left blank is left off.

**Stamp and signatures.** Upload the stamp image and each signatory's signature. Missing ones print as a blank signature line.

**Proposal wording.** The text used in proposals. Registrations, quality statement, credentials and indemnity insurance are blank until you fill them in, because they are claims about your firm.

**Emails.** Two parts:

1. **Accounts:** the mailboxes Office Flow sends from. Choose a preset (Google, Microsoft 365, Zoho) or enter any mail server, then add the address and password. For Google, use an app password, not the normal one. Press **Test** to send yourself a test email.
2. **Who sends what:** for each kind of email (account, billing, proposals, services and reports, HR), pick the sending account, the sender name, and who gets a copy.

**AI.** Paste a Google Gemini API key, press **Test key**, then tick the features you want: assistant chat, invoice, client and lead drafts, reading PDF bank statements, and leads discovery. Features that are off disappear for everyone. **Remove key** turns all of them off.

Other settings: regions, service categories and the list of services, questionnaire templates and leave types.

## Troubleshooting

| Problem | What to do |
| --- | --- |
| A menu item or page is missing | Your role doesn't include it. Ask your administrator |
| The AI chat button or Leads Discovery is missing | AI is off for your firm, or that feature isn't ticked. A super admin can turn it on under Settings → Branding → AI |
| PDFs show "Office Flow" instead of the firm's name | Branding hasn't been saved yet. A super admin fills in Settings → Branding |
| A signature line is blank on a receipt | The person who issued it has no signature on file. A super admin can upload one |
| Emails don't arrive | Check the spam folder. A super admin can press **Test** on the sending account in Settings → Branding → Emails |
| No push notifications | Allow notifications for the site in your browser settings |
| You are signed out unexpectedly | Sign in again. If it keeps happening, tell your administrator |

If you can't add a service type because Settings → Services shows no tabs, there are no categories yet. Add one with **Add category** first.

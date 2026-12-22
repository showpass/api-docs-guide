# Showpass Webhooks: Introduction

Showpass webhooks send notifications when subscribed organization events occur, allowing you to automate workflows and integrate with external systems. Delivery is asynchronous, so build receivers that tolerate delay and duplicate attempts.

## What are webhooks?

Webhooks are HTTP callbacks that Showpass sends to your server when specific events happen, such as a purchase, refund, or ticket transfer. Your application receives an HTTP POST and can respond automatically.

---

## Key concepts

### Endpoint

A publicly accessible URL on your server (or on a third-party service such as Zapier) where Showpass can send HTTP POST requests containing event data. You will listen for Showpass events at this endpoint.

**Example:** `https://yoursite.com/api/showpass-webhook`

---

### Event

Event is an action within Showpass that triggers a webhook notification. You can find the list of events in section 4.

---

### Payload

JSON data sent from Showpass containing event details. Invoice event payloads contain a selected invoice representation, which can include customer, item, and transaction fields. Check the [invoice payload reference](/webhooks/webhooks-payload-invoice-object) for the documented fields.

---

### Secret key

A unique token provided when you create an endpoint. Use this to validate the `X-SHOWPASS-SIGNATURE` header against the root payload `id`.

> **Security:** The current signature covers the root `id`, not the complete body. See [signature verification and its limits](/webhooks/webhooks-security) before acting on payload data.

---

### Logs

Showpass maintains delivery logs showing success/failure status for each webhook attempt. Use these for monitoring and troubleshooting.

---

## Partner attribution

Supported Partner integrations can optionally receive `partner_slug` and
`partner_external_user_id` in webhook payloads. This uses the existing webhook events and
URL.
See [Partner attribution in webhooks](/api/partner-api-webhooks) for details.

---

## Membership purchase linkage

Existing invoice webhooks include `membership_links` on invoice items and ticket items. These identifiers
connect tickets generated from a membership to the exact membership purchase or
renewal that granted access. Subscribe to the existing Purchase event
(`invoice.purchase`); there is no separate Memberships event to select.

See [Membership purchase linkage in the invoice payload](/webhooks/webhooks-payload-invoice-object#membership-purchase-linkage)
for fields, examples, and handling older payloads.

---

## Why use webhooks?

### Real-time automation
Receive notifications after subscribed events occur. Reconcile important state with the API when correctness depends on delivery.

### Seamless integration
Connect Showpass with CRM systems, email platforms, accounting software, analytics tools, and custom applications.

### Workflow efficiency
Automate tasks like:
- Updating customer records in your CRM
- Sending custom receipts or confirmation emails
- Syncing sales data with accounting software
- Managing mailing lists based on purchases
- Triggering inventory updates

### Reduced overhead
Eliminate manual data entry and frequent API polling to check for changes.

---

## Getting started

Ready to set up webhooks? Continue to the next section on [Setup and Management](/webhooks/webhooks-setup-and-management) to configure your first endpoint.

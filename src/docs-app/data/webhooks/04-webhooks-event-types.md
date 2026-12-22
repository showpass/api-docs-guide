# Showpass Webhooks: Event types


Showpass webhooks notify your application about various events that occur within the platform. When configuring a webhook endpoint in the Showpass dashboard, you will select the specific event(s) for which you want to receive notifications at that endpoint.

---

## Available webhook events

Below is a list of the events for which Showpass currently provides webhook support. Understanding these events is crucial for building targeted integrations.

| Event Name            | Description                                                                                                                                                                                                                            | Typically Triggers On                                        |
| --------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------ |
| `invoice.purchase`    | Triggered when a new order is successfully created and paid for. This is a common event for initiating fulfillment, sending custom receipts, or updating CRM records.                                                                  | Successful completion of a new purchase.                     |
| `invoice.refund`      | Triggered when a transaction (or part of it) is successfully refunded. Use this to update order statuses, adjust inventory (if applicable), or notify accounting systems.                                                              | Successful processing of a refund.                           |
| `invoice.void`        | Triggered when a previously completed transaction is voided. This might occur for various reasons, such as correcting an error or handling a chargeback.                                                                               | Successful voiding of a transaction.                         |
| `invoice.transfer`    | Triggered when a ticket transfer has been completed, and **new invoices and tickets have been generated for the recipient**. This event typically contains the details of the _new_ items for the recipient.                           | Completion of a ticket transfer (recipient's side).          |
| `invoice.transferred` | Triggered when a ticket transfer has been completed. This event updates the **original invoice and ticket items**, often marking the original tickets as voided or transferred. Use this to manage the status of the original tickets. | Completion of a ticket transfer (original purchaser's side). |
| `webhook.test`        | A manual connectivity test. Its request body is webhook configuration data, including the secret, not an invoice example. Treat it as sensitive. | Manually sent from Showpass webhook settings. |

Invoice event requests have root `event_type`, `id`, `webhook_event_uuid`, and `data` fields. The root `id` is the invoice transaction ID. The `data` field is the serialized invoice at event creation. The root `webhook_event_uuid` identifies an event across deliveries. Test requests use a different body: the webhook configuration, with root `id`, `name`, `url`, `venue`, `is_enabled`, `event_types`, `description`, and `secret`. The test request body has no root `event_type` or `webhook_event_uuid`.

The current signature authenticates only the root `id`, not the body. See [Security](/webhooks/webhooks-security) and the [invoice payload reference](/webhooks/webhooks-payload-invoice-object).

---

## Partner attribution

The purchase, refund, void, and transfer events can include optional partner
customer fields for supported Partner integrations. See [Partner attribution in
webhooks](/api/partner-api-webhooks).

---

## Membership purchases and generated tickets

Membership purchases, renewals, and their generated ticket invoices use
`invoice.purchase`. Select Purchase when configuring the endpoint. An existing
enabled endpoint subscribed to Purchase can receive these notifications without
a new subscription or endpoint.

A membership charge notification is created after membership processing captures its purchase identifiers. A generated
ticket notification has its own invoice transaction and includes the source
purchase in `ticket_items[].membership_links`. Neither delivery order nor arrival
together is guaranteed. See [Membership purchase linkage](/webhooks/webhooks-payload-invoice-object#membership-purchase-linkage).

---

## Subscribing to events

When you set up or edit a webhook endpoint in the Showpass dashboard (as described in "Setup and Management"), you will be able to select one or more of these event types. Your endpoint will then only receive notifications for the events it is subscribed to.

---

## Choosing the right events

Consider what actions in Showpass are relevant to your integration:

- **For sales and order management:** `invoice.purchase`, `invoice.refund`, and `invoice.void` are fundamental
- **For tracking ticket lifecycle:** `invoice.transfer` and `invoice.transferred` become important if you need to track the full lifecycle of tickets, especially with resale or transfer features
- **For testing:** Always subscribe your endpoint to `webhook.test` during development and for ongoing health checks

> **Note:** The data payload sent with each event (particularly for invoice-related events) will typically be an "Invoice" object, detailed in the next section. The `event_type` field within the payload will indicate which specific event triggered the webhook.

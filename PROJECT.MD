A list of current files making API requests

'/InvoiceList.vue:    invoices.value = await get('api/payment/invoices/');
'/InvoiceDetail.vue:    invoice.value = await get(`api/payment/invoices/${invoiceNumber}/`);
'/DevView.vue:        result = await get(endpoint.value);
'/DevView.vue:        result = await post(endpoint.value, requestData);
'/HostingServices.vue:  ' get('api/packages/');
'/HostingServices.vue:  ' get('api/product-list/');
'/HostingServices.vue:  ' get(`api/generate-cpanel-login-url/${serviceID}/`);
'/HostingServices.vue:  ' get(`api/generate-plesk-login-url/${serviceID}/`);
'/ChatCustomer.vue:  ' get('helpdesk/api/users/me/');
'/ChatCustomer.vue:  ' get('helpdesk/api/chat/rooms/');
'/ChatCustomer.vue:      ' get('helpdesk/api/users/');
'/ChatCustomer.vue:  ' get(`helpdesk/api/chat/rooms/${room.id}/messages/`);
'/ChatCustomer.vue:      ' post('helpdesk/api/chat/rooms/', {
'/ResourceManager.vue:  ' get('api/product-list/');
'/ResourceManager.vue:    const data = await get(`api/api/resource-usage/${serviceId}/`);
'/Domains.vue:    //const response = await get(`api/user-domains/${domain.id}/dns`);
'/Domains.vue:  ' get('api/user-domains/')
'/Domains.vue:    await post(`/api/domains/${selectedDomain.value.id}/renew`);
'/Domains.vue:    //const response = await get(`api/user-domains/${selectedDomain.value.id}`);
'/Domains.vue:  ' get('api/user-domains/')
'/Domains.vue:    //const response = await post(`api/user-domains/${selectedDomain.value.id}/dns`, newDnsRecord.value);
'/Domains.vue:  ' get('api/user-domains/')
'/Domains.vue:  ' get('api/user-domains/')
'/Domains.vue:   // await post(`api/user-domains/${selectedDomain.value.id}/dns/${record.id}/delete`);
'/Domains.vue: ' get('api/user-domains/')
'/Domains.vue:  ' get('api/user-domains/');
'/SupportTickets.vue:    await post(`helpdesk/api/user/tickets/${ticketId}/upload_attachment/`, formData, {
'/SupportTickets.vue:  ' get('api/product-list/');
'/SupportTickets.vue:    const getResponse = await get(`helpdesk/api/user/tickets/?${params.toString()}`);
'/SupportTickets.vue:    const ticketResponse = await get(`helpdesk/api/user/tickets/${ticketId}/`);
'/SupportTickets.vue:      ' get('helpdesk/api/queues/');
'/SupportTickets.vue:    const getResponse = await get(`helpdesk/api/user/tickets/${ticketId}/followups/`);
'/SupportTickets.vue:    await post('helpdesk/api/user/tickets/', formData);
'/SupportTickets.vue:    await post(`helpdesk/api/user/tickets/${selectedTicket.value.id}/followups/`, formData);
'/InvoiceDetail copy.vue:    invoice.value = await get(`api/payment/invoices/${invoiceNumber}/`);
'/Dashboard.vue:  ' get('api/product-list/');
'/Dashboard.vue:  ' get('api/user-domains/');
'/Dashboard.vue:  ' get('helpdesk/api/user/tickets/');
'/Dashboard.vue:  ' get('api/api/resource-usage/');
'/Pricing.vue:  ' get<CpanelPackage[]>('api/packages/');
'/Pricing.vue:      const values = featureMap.get(featureName);
'/Pricing.vue:      sortedRows.push({ name: featureName, values: featureMap.get(featureName)! });
'/Pricing.vue:  post("frontend-app/add-product/", {
'/AdminSupport.vue:  ' get('api/api/support/queues/');
'/AdminSupport.vue:  ' get(`api/api/support/tickets/?queue=${queueId}`);
'/AdminSupport.vue:  ' post('api/api/support/queues/', payload);
'/SrReturn.vue:   const verify = await post(`${import.meta.env.VITE_BACKEND_URI}/payment-providers/api/payment-processors/stripe/verify-payment/${paymentIntent.id}/${invoice_id.value}/`,{
'/DomainRegisterComponent.vue:  ' get('api/available-domain-extension-list/');
'/usePayment.ts:    ' post<{ order_number: string }>('api/payment/submit-order-for-payment/');
'/usePayment.ts:      await post('api/payment/verify-payment/', {
'/usePayment.ts:            await post('api/payment/verify-payment/', {
'/usePayment.ts:    ' get('api/payment/payment-methods/');
'/usePayment.ts:    ' get('api/payment/payment-processors/');
'/usePayment.ts:    ' post(
'/useAddress.ts:    ' get('api/addresses/');
'/useAddress.ts:        await post(`api/addresses/${selectedAddressId.value}/set-default/`, {
'/useAddress.ts:    ' post('api/addresses/', {
'/paymentsBackup.ts:      const ctx = await post("api/payment/payment-processors/stripe/initialize-payment/", {
'/paymentsBackup.ts:      const ctx = await post("api/payment/payment-processors/paypal/initialize-payment/", {
'/paymentsBackup.ts:              ' post('api/payment/payment-processors/verify-payment/', {
'/paymentsBackup.ts:              ' post('api/payment/payment-processors/verify-payment/', {
'/paymentsBackup.ts:    ' get('api/payment/payment-processors/get-payment-methods/');
'/paymentsBackup.ts:    ' get('api/payment/payment-processors/');
'/paymentsBackup.ts:    ' post(
'PaymentStep copy.vue:    let ctxData = await get("api/payment/payment-processors/get-ctx/");
./src/services/chatService.ts:    return get('chats/');
./src/services/chatService.ts:    return get(`chats/${id}/`);
./src/services/chatService.ts:    return post('chats/', backendPayload);
./src/services/chatService.ts:    await post(`chats/${chatId}/assign/`, { staff_id: staffId });
./src/services/chatService.ts:    await post(`chats/${chatId}/close/`);
./src/services/chatService.ts:    await post(`chats/${chatId}/messages/mark_read/`);
./src/services/chatService.ts:    return get('users/staff/');
./src/services/chatService.ts:    // return get('users/online_staff/');
./src/services/chatService.ts:    return get('visitors/online/');
./src/services/getDomainExtensions.js:    let response = await get("frontend-app/available-domain-extension-list/");
./src/services/api.ts.auth0:  ' instance.get(url, { params })
./src/services/api.ts.auth0:  ' instance.post(url, data)
./src/services/api.ts.auth0:  ' instance.post(url, formData, {
./src/services/api.ts.auth0:  ' instance.get(url, {
./src/services/apiSearchDomain.js:  ' post('api/domain-check/', payload);
./src/services/api.ts:  ' instance.get(url, { params })
./src/services/api.ts:  ' instance.post(url, data, config);
./src/services/api.ts:  ' instance.post(url, formData);
./src/services/api.ts:  ' instance.post(url, formData, {
./src/services/api.ts:  ' instance.get(url, {
./src/store/domainStore.js:      ' post('api/domain-check/', {
./src/store/domainStore.js:      ' post('api/domain-check/', payload);
./src/store/domainStore.js:      ' post('api/domain-check/', payload);
./src/store/shoppingCart.js:        this.items = await get('api/cart-lines/');
./src/store/shoppingCart.js:        await post('api/delete-line/', { line_id: lineId });
./src/store/chat.js:    async function toggleWidget() {
./src/store/chat.js:            const newConversation = await post('api/conversations/start/');
./src/store/chat.js:            const responseData = await get('frontend-appconversations/');
./src/store/chat.js:            const responseData = await get(`api/conversations/${conversationId}/messages/`);
./src/store/cartTotal.js:      ' get('api/cart-total/');
./src/store/address.js:      ' get('api/user-credentials/')
./src/store/invoices.ts:    ' get<Invoice[]>('api/billing/invoices/');
'/ContactSalesModal.vue:  ' get('helpdesk/api/queues/');
'/ContactSalesModal.vue:    await post('helpdesk/api/tickets/', formData, false); // Pass false for requiresAuth
'/Dashboard.vue:  ' get('api/users/');
'/TicketList.vue:    await post(`helpdesk/api/user/tickets/${ticketId}/upload_attachment/`, formData, {
'/TicketList.vue:  ' get('api/product-list/');
'/TicketList.vue:    const getResponse = await get(`helpdesk/api/user/tickets/?${params.toString()}`);
'/TicketList.vue:    const ticketResponse = await get(`helpdesk/api/user/tickets/${ticketId}/`);
'/TicketList.vue:      ' get('helpdesk/api/queues/');
'/TicketList.vue:    const getResponse = await get(`helpdesk/api/user/tickets/${ticketId}/followups/`);
'/TicketList.vue:    await post('helpdesk/api/user/tickets/', formData);
'/TicketList.vue:    await post(`helpdesk/api/user/tickets/${selectedTicket.value.id}/followups/`, formData);
'/layout/HeaderBar.vue:  ' post('api/account/top-up/', {
'/layout/HeaderBar.vue:    const data = await get('api/account/balance/');
'/DomainManagement.vue:  ' get('api/domains/');
'/DomainManagement.vue:  ' get(`api/domains/${domainId}/dns/`);
'/UsersList.vue:  ' get('api/users/');
'/UsersList.vue:    await post('api/users/', newUser.value);
;
'/UsersList.vue:''' get('api/users/');

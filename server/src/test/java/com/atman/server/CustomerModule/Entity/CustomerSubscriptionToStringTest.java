package com.atman.server.CustomerModule.Entity;

import org.junit.jupiter.api.Test;

import java.util.List;

import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;

class CustomerSubscriptionToStringTest {

    @Test
    void customerAndSubscriptionStringRepresentationsDoNotRecurse() {
        CustomerEntity customer = new CustomerEntity();
        SubscriptionEntity subscription = new SubscriptionEntity();
        customer.setSubscription(List.of(subscription));
        subscription.setCustomer(customer);

        assertDoesNotThrow(customer::toString);
        assertDoesNotThrow(subscription::toString);
        assertDoesNotThrow(() -> customer.hashCode());
        assertDoesNotThrow(() -> subscription.hashCode());
    }
}

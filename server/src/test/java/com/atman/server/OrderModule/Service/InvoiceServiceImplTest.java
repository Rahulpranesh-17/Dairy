package com.atman.server.OrderModule.Service;

import com.atman.server.Admin.Enum.UserRole;
import com.atman.server.CustomerModule.Entity.CustomerEntity;
import com.atman.server.CustomerModule.Service.Impl.CustomerService;
import com.atman.server.OrderModule.Entity.InvoiceEntity;
import com.atman.server.OrderModule.Enum.PaymentStatus;
import com.atman.server.OrderModule.Repository.InvoiceRepository;
import com.atman.server.OrderModule.Service.Impl.OrderService;
import com.atman.server.VendorModule.Entity.VendorEntity;
import com.atman.server.VendorModule.Service.Impl.VendorService;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class InvoiceServiceImplTest {

    private final InvoiceRepository invoiceRepository = mock(InvoiceRepository.class);
    private final OrderService orderService = mock(OrderService.class);
    private final VendorService vendorService = mock(VendorService.class);
    private final CustomerService customerService = mock(CustomerService.class);
    private final InvoiceServiceImpl invoiceService =
            new InvoiceServiceImpl(invoiceRepository, orderService, vendorService, customerService, null, null);

    @Test
    void doesNotGenerateCustomerInvoiceWhenNothingIsDue() {
        UUID customerId = UUID.randomUUID();
        LocalDateTime lastBilledDate = LocalDateTime.now().minusDays(1);
        CustomerEntity customer = mock(CustomerEntity.class);
        when(customerService.getCustomerById(customerId)).thenReturn(customer);
        when(customer.getId()).thenReturn(customerId);
        when(customer.getUserRole()).thenReturn(UserRole.CUSTOMER);
        when(customer.getLastBilledDate()).thenReturn(lastBilledDate);
        when(orderService.getOrderTotalForCustomer(eq(customerId), eq(lastBilledDate), any(LocalDateTime.class)))
                .thenReturn(BigDecimal.ZERO);

        IllegalArgumentException exception = assertThrows(
                IllegalArgumentException.class,
                () -> invoiceService.generateInvoiceForCustomer(customerId)
        );

        assertEquals(
                "No invoice can be generated because there is no amount due for this account in the current billing period.",
                exception.getMessage()
        );
        verify(invoiceRepository, never()).save(any());
        verify(customerService, never()).updateBillingDetails(eq(customerId), any(LocalDateTime.class));
    }

    @Test
    void doesNotGenerateVendorInvoiceWhenNothingIsDue() {
        UUID vendorId = UUID.randomUUID();
        LocalDateTime lastBilledDate = LocalDateTime.now().minusDays(1);
        VendorEntity vendor = mock(VendorEntity.class);
        when(vendorService.getVendorById(vendorId)).thenReturn(vendor);
        when(vendor.getId()).thenReturn(vendorId);
        when(vendor.getUserRole()).thenReturn(UserRole.VENDOR);
        when(vendor.getLastBilledDate()).thenReturn(lastBilledDate);
        when(orderService.getOrderTotalForVendor(eq(vendorId), eq(lastBilledDate), any(LocalDateTime.class)))
                .thenReturn(BigDecimal.ZERO);

        IllegalArgumentException exception = assertThrows(
                IllegalArgumentException.class,
                () -> invoiceService.generateInvoiceForVendor(vendorId)
        );

        assertEquals(
                "No invoice can be generated because there is no amount due for this account in the current billing period.",
                exception.getMessage()
        );
        verify(invoiceRepository, never()).save(any());
        verify(vendorService, never()).updateBillingDetails(eq(vendorId), any(LocalDateTime.class));
    }

    @Test
    void carriesCustomerUnpaidBalanceIntoNextInvoice() {
        UUID customerId = UUID.randomUUID();
        LocalDateTime lastBilledDate = LocalDateTime.now().minusMonths(1);
        CustomerEntity customer = mock(CustomerEntity.class);
        InvoiceEntity previousInvoice = InvoiceEntity.builder()
                                                     .totalAmount(new BigDecimal("10.00"))
                                                     .amountToPay(new BigDecimal("10.00"))
                                                     .amountPaid(new BigDecimal("5.00"))
                                                     .build();
        when(customerService.getCustomerById(customerId)).thenReturn(customer);
        when(customer.getId()).thenReturn(customerId);
        when(customer.getUserRole()).thenReturn(UserRole.CUSTOMER);
        when(customer.getLastBilledDate()).thenReturn(lastBilledDate);
        when(orderService.getOrderTotalForCustomer(eq(customerId), eq(lastBilledDate), any(LocalDateTime.class)))
                .thenReturn(new BigDecimal("10.00"));
        when(invoiceRepository.findFirstByUserIdAndUserRoleOrderByToDateDescCreatedAtDesc(customerId, UserRole.CUSTOMER))
                .thenReturn(Optional.of(previousInvoice));
        when(invoiceRepository.save(any(InvoiceEntity.class))).thenAnswer(invocation -> invocation.getArgument(0));

        InvoiceEntity invoice = invoiceService.generateInvoiceForCustomer(customerId);

        assertAmountEquals("15.00", invoice.getTotalAmount());
        assertAmountEquals("15.00", invoice.getAmountToPay());
        assertAmountEquals("0", invoice.getAmountPaid());
    }

    @Test
    void doesNotCarryFullyPaidCustomerBalanceIntoNextInvoice() {
        UUID customerId = UUID.randomUUID();
        LocalDateTime lastBilledDate = LocalDateTime.now().minusMonths(1);
        CustomerEntity customer = mock(CustomerEntity.class);
        InvoiceEntity previousInvoice = InvoiceEntity.builder()
                                                     .totalAmount(new BigDecimal("10.00"))
                                                     .amountToPay(BigDecimal.ZERO)
                                                     .amountPaid(new BigDecimal("10.00"))
                                                     .build();
        when(customerService.getCustomerById(customerId)).thenReturn(customer);
        when(customer.getId()).thenReturn(customerId);
        when(customer.getUserRole()).thenReturn(UserRole.CUSTOMER);
        when(customer.getLastBilledDate()).thenReturn(lastBilledDate);
        when(orderService.getOrderTotalForCustomer(eq(customerId), eq(lastBilledDate), any(LocalDateTime.class)))
                .thenReturn(new BigDecimal("2.00"));
        when(invoiceRepository.findFirstByUserIdAndUserRoleOrderByToDateDescCreatedAtDesc(customerId, UserRole.CUSTOMER))
                .thenReturn(Optional.of(previousInvoice));
        when(invoiceRepository.save(any(InvoiceEntity.class))).thenAnswer(invocation -> invocation.getArgument(0));

        InvoiceEntity invoice = invoiceService.generateInvoiceForCustomer(customerId);

        assertAmountEquals("2.00", invoice.getTotalAmount());
        assertAmountEquals("2.00", invoice.getAmountToPay());
    }

    @Test
    void carriesVendorUnpaidBalanceIntoNextInvoice() {
        UUID vendorId = UUID.randomUUID();
        LocalDateTime lastBilledDate = LocalDateTime.now().minusMonths(1);
        VendorEntity vendor = mock(VendorEntity.class);
        InvoiceEntity previousInvoice = InvoiceEntity.builder()
                                                     .totalAmount(new BigDecimal("10.00"))
                                                     .amountToPay(new BigDecimal("5.00"))
                                                     .amountPaid(new BigDecimal("5.00"))
                                                     .build();
        when(vendorService.getVendorById(vendorId)).thenReturn(vendor);
        when(vendor.getId()).thenReturn(vendorId);
        when(vendor.getUserRole()).thenReturn(UserRole.VENDOR);
        when(vendor.getLastBilledDate()).thenReturn(lastBilledDate);
        when(orderService.getOrderTotalForVendor(eq(vendorId), eq(lastBilledDate), any(LocalDateTime.class)))
                .thenReturn(new BigDecimal("10.00"));
        when(invoiceRepository.findFirstByUserIdAndUserRoleOrderByToDateDescCreatedAtDesc(vendorId, UserRole.VENDOR))
                .thenReturn(Optional.of(previousInvoice));
        when(invoiceRepository.save(any(InvoiceEntity.class))).thenAnswer(invocation -> invocation.getArgument(0));

        InvoiceEntity invoice = invoiceService.generateInvoiceForVendor(vendorId);

        assertAmountEquals("15.00", invoice.getTotalAmount());
        assertAmountEquals("15.00", invoice.getAmountToPay());
        assertAmountEquals("0", invoice.getAmountPaid());
    }

    @Test
    void updatesRemainingBalanceWhenRecordingPartialPayment() {
        UUID invoiceId = UUID.randomUUID();
        InvoiceEntity invoice = InvoiceEntity.builder()
                                             .id(invoiceId)
                                             .totalAmount(new BigDecimal("10.00"))
                                             .amountToPay(new BigDecimal("10.00"))
                                             .amountPaid(BigDecimal.ZERO)
                                             .build();
        when(invoiceRepository.findById(invoiceId)).thenReturn(Optional.of(invoice));
        when(invoiceRepository.save(any(InvoiceEntity.class))).thenAnswer(invocation -> invocation.getArgument(0));

        InvoiceEntity updatedInvoice = invoiceService.updateInvoicePayment(invoiceId, new BigDecimal("5.00"));

        assertAmountEquals("10.00", updatedInvoice.getTotalAmount());
        assertAmountEquals("5.00", updatedInvoice.getAmountPaid());
        assertAmountEquals("5.00", updatedInvoice.getAmountToPay());
        assertEquals(PaymentStatus.PARTIAL, updatedInvoice.getPaymentStatus());
    }

    private void assertAmountEquals(String expected, BigDecimal actual) {
        assertEquals(0, new BigDecimal(expected).compareTo(actual));
    }
}

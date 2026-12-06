package com.atman.server.OrderModule.Service;

import com.atman.server.Admin.Enum.UserRole;
import com.atman.server.CustomerModule.Entity.CustomerEntity;
import com.atman.server.CustomerModule.Service.Impl.CustomerService;
import com.atman.server.OrderModule.Entity.InvoiceEntity;
import com.atman.server.OrderModule.Enum.PaymentStatus;
import com.atman.server.OrderModule.Repository.InvoiceRepository;
import com.atman.server.OrderModule.Service.Impl.InvoiceService;
import com.atman.server.OrderModule.Service.Impl.OrderService;
import com.atman.server.Specification.ConnectionResponseBuilder;
import com.atman.server.Specification.DTO.ConnectionRequestDTO;
import com.atman.server.Specification.DTO.ConnectionResponseDTO;
import com.atman.server.Specification.SpecificationBuilder;
import com.atman.server.VendorModule.Entity.VendorEntity;
import com.atman.server.VendorModule.Service.Impl.VendorService;
import jakarta.persistence.EntityNotFoundException;
import jakarta.transaction.Transactional;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.UUID;


@Service
@Transactional
@RequiredArgsConstructor
public class InvoiceServiceImpl implements InvoiceService {

    private final InvoiceRepository invoiceRepository;
    private final OrderService orderService;
    private final VendorService vendorService;
    private final CustomerService customerService;
    private final SpecificationBuilder<InvoiceEntity> specificationBuilder;
    private final ConnectionResponseBuilder connectionResponseBuilder;

    @Override
    public InvoiceEntity generateInvoiceForCustomer(UUID customerId) {
        CustomerEntity customerById = customerService.getCustomerById(customerId);
        LocalDateTime currentDate = LocalDateTime.now();
        BigDecimal orderAmount = orderService.getOrderTotalForCustomer(customerId, customerById.getLastBilledDate(), currentDate);
        ensureAmountDue(orderAmount);
        BigDecimal invoiceAmount = orderAmount.add(getOutstandingBalance(customerId, customerById.getUserRole()));
        InvoiceEntity savedInvoice = saveInvoice(customerById.getId(), customerById.getUserRole(), invoiceAmount, currentDate, customerById.getLastBilledDate());
        customerService.updateBillingDetails(customerId, savedInvoice.getToDate());
        return savedInvoice;
    }

    private InvoiceEntity saveInvoice(UUID userId, UserRole userRole, BigDecimal orderAmount, LocalDateTime currentDate, LocalDateTime lastBilledDate) {
        InvoiceEntity invoiceEntity = InvoiceEntity.builder()
                                                   .userId(userId)
                                                   .userRole(userRole)
                                                   .totalAmount(orderAmount)
                                                   .paymentStatus(PaymentStatus.PENDING)
                                                   .fromDate(lastBilledDate)
                                                   .toDate(currentDate)
                                                   .amountPaid(BigDecimal.ZERO)
                                                   .amountToPay(orderAmount)
                                                   .build();
        return invoiceRepository.save(invoiceEntity);
    }

    @Override
    public InvoiceEntity generateInvoiceForVendor(UUID vendorId) {
        VendorEntity vendorById = vendorService.getVendorById(vendorId);
        LocalDateTime currentDate = LocalDateTime.now();
        BigDecimal orderAmount = orderService.getOrderTotalForVendor(vendorId, vendorById.getLastBilledDate(), currentDate);
        ensureAmountDue(orderAmount);
        BigDecimal invoiceAmount = orderAmount.add(getOutstandingBalance(vendorId, vendorById.getUserRole()));
        InvoiceEntity savedInvoiceEntity = saveInvoice(vendorById.getId(), vendorById.getUserRole(), invoiceAmount, currentDate, vendorById.getLastBilledDate());
        vendorService.updateBillingDetails(vendorId, savedInvoiceEntity.getToDate());
        return savedInvoiceEntity;
    }

    private BigDecimal getOutstandingBalance(UUID userId, UserRole userRole) {
        return invoiceRepository.findFirstByUserIdAndUserRoleOrderByToDateDescCreatedAtDesc(userId, userRole)
                                .map(InvoiceEntity::calculateOutstandingBalance)
                                .orElse(BigDecimal.ZERO);
    }

    private void ensureAmountDue(BigDecimal amount) {
        if (amount == null || amount.signum() <= 0) {
            throw new IllegalArgumentException("No invoice can be generated because there is no amount due for this account in the current billing period.");
        }
    }

    @Override
    public InvoiceEntity deleteInvoice(UUID invoiceId) {
        InvoiceEntity invoiceById = getInvoiceById(invoiceId);
        invoiceRepository.delete(invoiceById);
        return invoiceById;
    }

    @Override
    public InvoiceEntity updateInvoicePayment(UUID invoiceId, BigDecimal amountPaid) {
        InvoiceEntity invoiceById = getInvoiceById(invoiceId);
        BigDecimal totalPaid = invoiceById.getAmountPaid().add(amountPaid);
        invoiceById.setAmountPaid(totalPaid);
        invoiceById.setAmountToPay(invoiceById.getTotalAmount().subtract(totalPaid).max(BigDecimal.ZERO));
        PaymentStatus newStatus = calculatePaymentStatus(totalPaid, invoiceById.getTotalAmount());
        invoiceById.setPaymentStatus(newStatus);
        return invoiceRepository.save(invoiceById);
    }

    public PaymentStatus calculatePaymentStatus(BigDecimal amountPaid, BigDecimal amountToPay) {
        int comparison = amountPaid.compareTo(amountToPay);

        switch(comparison) {
            case -1 -> {
                return amountPaid.compareTo(BigDecimal.ZERO) == 0 ? PaymentStatus.PENDING : PaymentStatus.PARTIAL;
            }
            case 0 -> {
                return PaymentStatus.SUCCESS;
            }
            case 1 -> {
                return PaymentStatus.OVERPAID;
            }
            default -> throw new IllegalStateException("Unexpected comparison result: " + comparison);
        }
    }

    @Override
    public InvoiceEntity getInvoiceById(UUID invoiceId) {
        return invoiceRepository.findById(invoiceId)
                                .orElseThrow(() -> new EntityNotFoundException("invoice not found" + invoiceId));
    }

    @Override
    public ConnectionResponseDTO<InvoiceEntity> getAllInvoices(ConnectionRequestDTO connectionRequestDTO) {
        return connectionResponseBuilder.build(invoiceRepository, specificationBuilder, connectionRequestDTO);
    }
}

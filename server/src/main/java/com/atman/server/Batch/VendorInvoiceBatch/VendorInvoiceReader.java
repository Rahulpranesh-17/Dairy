package com.atman.server.Batch.VendorInvoiceBatch;

import com.atman.server.Batch.DTO.VendorInvoiceReaderDTO;
import lombok.RequiredArgsConstructor;
import org.springframework.batch.infrastructure.item.database.JdbcPagingItemReader;
import org.springframework.batch.infrastructure.item.database.Order;
import org.springframework.batch.infrastructure.item.database.PagingQueryProvider;
import org.springframework.batch.infrastructure.item.database.builder.JdbcPagingItemReaderBuilder;
import org.springframework.batch.infrastructure.item.database.support.SqlPagingQueryProviderFactoryBean;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.jdbc.core.BeanPropertyRowMapper;

import javax.sql.DataSource;
import java.util.Map;

@Configuration
@RequiredArgsConstructor
public class VendorInvoiceReader {

    private final DataSource dataSource;

    @Bean
    public JdbcPagingItemReader<VendorInvoiceReaderDTO> getOrderReader() throws Exception {
        return new JdbcPagingItemReaderBuilder<VendorInvoiceReaderDTO>().name("orderReader")
                                                                        .dataSource(dataSource)
                                                                        .queryProvider(queryProvider())
                                                                        .rowMapper(new BeanPropertyRowMapper<>(VendorInvoiceReaderDTO.class))
                                                                        .pageSize(100)
                                                                        .build();
    }

    private PagingQueryProvider queryProvider() throws Exception {
        SqlPagingQueryProviderFactoryBean factory = new SqlPagingQueryProviderFactoryBean();
        factory.setDataSource(dataSource);
        factory.setSelectClause("""
                SELECT v.id as vendorId, v.last_billed_date as lastBilledDate, CURRENT_DATE as currentBilledDate,
                SUM(oi.order_quantity * oi.price_per_quantity) + COALESCE((
                    SELECT GREATEST(
                        CASE WHEN i.balance_amount >= i.total_amount
                            THEN i.total_amount - i.paid_amount
                            ELSE i.balance_amount
                        END,
                        0
                    )
                    FROM invoices i
                    WHERE i.user_id = v.id AND i.user_role = 'VENDOR'
                    ORDER BY i.to_date DESC, i.created_at DESC
                    LIMIT 1
                ), 0) as totalAmount
                """);
        factory.setFromClause("FROM vendors v JOIN orders o ON o.delivered_by = v.id JOIN order_milk oi ON oi.order_id = o.id");
        factory.setWhereClause("WHERE o.order_status IN ('DELIVERED', 'INVOICED') AND o.created_at BETWEEN v.last_billed_date AND CURRENT_DATE");
        factory.setGroupClause("v.id HAVING SUM(oi.order_quantity * oi.price_per_quantity) > 0");
        factory.setSortKeys(Map.of("v.id", Order.ASCENDING));
        return factory.getObject();
    }
}
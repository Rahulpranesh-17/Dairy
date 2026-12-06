package com.atman.server.Batch.CustomerInvoiceBatch;

import com.atman.server.Batch.DTO.CustomerInvoiceReaderDTO;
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
public class CustomerInvoiceReader {

    private final DataSource dataSource;

    @Bean
    public JdbcPagingItemReader<CustomerInvoiceReaderDTO> getCustomerOrderReader() throws Exception {
        return new JdbcPagingItemReaderBuilder<CustomerInvoiceReaderDTO>().name("orderReader")
                                                                          .dataSource(dataSource)
                                                                          .queryProvider(queryProvider())
                                                                          .rowMapper(new BeanPropertyRowMapper<>(CustomerInvoiceReaderDTO.class))
                                                                          .pageSize(100)
                                                                          .build();
    }

    private PagingQueryProvider queryProvider() throws Exception {
        SqlPagingQueryProviderFactoryBean factory = new SqlPagingQueryProviderFactoryBean();
        factory.setDataSource(dataSource);
        factory.setSelectClause("""
                SELECT c.id as customerId, c.last_billed_date as lastBilledDate, CURRENT_DATE as currentBilledDate,
                SUM(oi.order_quantity * oi.price_per_quantity) + COALESCE((
                    SELECT GREATEST(
                        CASE WHEN i.balance_amount >= i.total_amount
                            THEN i.total_amount - i.paid_amount
                            ELSE i.balance_amount
                        END,
                        0
                    )
                    FROM invoices i
                    WHERE i.user_id = c.id AND i.user_role = 'CUSTOMER'
                    ORDER BY i.to_date DESC, i.created_at DESC
                    LIMIT 1
                ), 0) as totalAmount
                """);
        factory.setFromClause("FROM customers c JOIN orders o On o.delivered_to = c.id JOIN order_milk oi On oi.order_id = o.id");
        factory.setWhereClause("WHERE o.order_status IN ('DELIVERED', 'INVOICED') AND o.created_at BETWEEN c.last_billed_date AND CURRENT_DATE");
        factory.setGroupClause("c.id HAVING SUM(oi.order_quantity * oi.price_per_quantity) > 0");
        factory.setSortKeys(Map.of("c.id", Order.ASCENDING));
        return factory.getObject();
    }
}
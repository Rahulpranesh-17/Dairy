package com.atman.server.Graphql;

import com.atman.server.CustomerModule.Entity.CustomerEntity;
import com.atman.server.VendorModule.Entity.VendorEntity;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.graphql.execution.RuntimeWiringConfigurer;

@Configuration
public class GraphQLUnionConfig {

    @Bean
    public RuntimeWiringConfigurer userUnionTypeResolver() {
        return wiringBuilder -> wiringBuilder.type("User", typeRuntimeWiring ->
            typeRuntimeWiring.typeResolver(environment -> {
                Object value = environment.getObject();
                if(value instanceof CustomerEntity) {
                    return environment.getSchema().getObjectType("Customer");
                }
                if(value instanceof VendorEntity) {
                    return environment.getSchema().getObjectType("Vendor");
                }
                String implementation = value == null ? "null" : value.getClass().getName();
                throw new IllegalStateException("Unsupported GraphQL User implementation: " + implementation);
            })
        );
    }
}

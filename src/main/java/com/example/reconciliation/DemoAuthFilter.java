package com.example.reconciliation;

import java.io.IOException;
import java.util.Map;
import tools.jackson.databind.ObjectMapper;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

@Component
public class DemoAuthFilter extends OncePerRequestFilter {
    public static final String MERCHANT_ATTRIBUTE = "authenticatedMerchant";
    private final Map<String, String> tokens = Map.of(
        "Bearer merchant-a-demo-token", "merchant-a",
        "Bearer merchant-b-demo-token", "merchant-b");
    private final ObjectMapper objectMapper;

    public DemoAuthFilter(ObjectMapper objectMapper) {
        this.objectMapper = objectMapper;
    }

    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        String path = request.getRequestURI().substring(request.getContextPath().length());
        return !path.startsWith("/api/") || path.equals("/api/health");
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response,
                                  FilterChain chain) throws ServletException, IOException {
        String header = request.getHeader("Authorization");
        String merchantId = header == null ? null : tokens.get(header);
        if (merchantId == null) {
            response.setStatus(401);
            response.setContentType("application/json");
            objectMapper.writeValue(response.getOutputStream(),
                new Models.ApiError("UNAUTHORIZED", "A valid demo bearer token is required"));
            return;
        }
        request.setAttribute(MERCHANT_ATTRIBUTE, merchantId);
        chain.doFilter(request, response);
    }
}

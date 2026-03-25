package com.ems.backend.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;

import com.ems.backend.security.GoogleOauth2FailureHandler;
import com.ems.backend.security.GoogleOauth2SuccessHandler;
import com.ems.backend.security.JwtAuthenticationFilter;

@Configuration
@EnableMethodSecurity
public class SecurityConfig {

    private final JwtAuthenticationFilter jwtFilter;
    private final GoogleOauth2SuccessHandler googleOauth2SuccessHandler;
    private final GoogleOauth2FailureHandler googleOauth2FailureHandler;
    private final boolean googleSsoEnabled;

    public SecurityConfig(
            JwtAuthenticationFilter jwtFilter,
            GoogleOauth2SuccessHandler googleOauth2SuccessHandler,
            GoogleOauth2FailureHandler googleOauth2FailureHandler,
            @Value("${app.auth.google.enabled:false}") boolean googleSsoEnabled) {
        this.jwtFilter = jwtFilter;
        this.googleOauth2SuccessHandler = googleOauth2SuccessHandler;
        this.googleOauth2FailureHandler = googleOauth2FailureHandler;
        this.googleSsoEnabled = googleSsoEnabled;
    }

    @Bean
    public SecurityFilterChain filterChain(HttpSecurity http) throws Exception {
        http
                .csrf(csrf -> csrf.disable())
                .cors(cors -> {
                })
                .httpBasic(httpBasic -> httpBasic.disable())
                .formLogin(form -> form.disable())
                .logout(logout -> logout.disable())
                .sessionManagement(session -> session.sessionCreationPolicy(
                        googleSsoEnabled ? SessionCreationPolicy.IF_REQUIRED : SessionCreationPolicy.STATELESS))
                .authorizeHttpRequests(auth -> auth
                        .requestMatchers("/error")
                        .permitAll()
                        .requestMatchers("/api/v1/auth/login", "/api/v1/auth/refresh", "/api/v1/auth/logout")
                        .permitAll()
                        .requestMatchers("/oauth2/**", "/login/oauth2/**")
                        .permitAll()
                        .requestMatchers("/api/v1/admin/**").hasRole("ADMIN")
                        .requestMatchers("/api/v1/manager/**").hasAnyRole("ADMIN", "MANAGER")
                        .requestMatchers("/api/v1/employee/**").hasRole("EMPLOYEE")
                        .anyRequest().authenticated())
                .addFilterBefore(jwtFilter, UsernamePasswordAuthenticationFilter.class);

        if (googleSsoEnabled) {
            http.oauth2Login(oauth2 -> oauth2
                    .successHandler(googleOauth2SuccessHandler)
                    .failureHandler(googleOauth2FailureHandler));
        }

        return http.build();
    }
}

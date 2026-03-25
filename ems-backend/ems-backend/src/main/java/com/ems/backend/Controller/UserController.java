package com.ems.backend.Controller;

import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/user")
public class UserController {

    // 👤 EMPLOYEE DASHBOARD
    @PreAuthorize("hasRole('EMPLOYEE')")
    @GetMapping("/employee/dashboard")
    public String employeeDashboard() {
        return "Welcome Employee 🚀";
    }

    // 👨‍💼 MANAGER DASHBOARD
    @PreAuthorize("hasRole('MANAGER')")
    @GetMapping("/manager/dashboard")
    public String managerDashboard() {
        return "Welcome Manager 🚀";
    }
}
package com.ems.backend.Service;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Locale;
import java.util.Objects;
import java.util.UUID;

import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.util.Assert;

import com.ems.backend.dto.request.CreateEmployeeRequestDTO;
import com.ems.backend.dto.request.UpdateUserRequestDTO;
import com.ems.backend.dto.request.UserRequestDTO;
import com.ems.backend.dto.response.ActionMessageResponse;
import com.ems.backend.dto.response.UserResponseDTO;
import com.ems.backend.exception.BadRequestException;
import com.ems.backend.exception.ConflictException;
import com.ems.backend.exception.ForbiddenException;
import com.ems.backend.exception.NotFoundException;
import com.ems.backend.exception.UnauthorizedException;
import com.ems.backend.model.AuthProviderType;
import com.ems.backend.model.Role;
import com.ems.backend.model.User;
import com.ems.backend.model.UserStatus;
import com.ems.backend.repository.UserRepository;

@Service
public class UserService {

    private static final DateTimeFormatter RESPONSE_TIME_FORMATTER = DateTimeFormatter.ISO_LOCAL_DATE_TIME;

    private final UserRepository userRepository;
    private final BCryptPasswordEncoder passwordEncoder;

    public UserService(UserRepository userRepository,
            BCryptPasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }

    public List<UserResponseDTO> getAllUsers() {
        return userRepository.findAll()
                .stream()
                .map(this::toResponse)
                .toList();
    }

    public List<UserResponseDTO> getEmployees() {
        return userRepository.findAll()
                .stream()
                .filter(user -> user.getRole() == Role.EMPLOYEE)
                .map(this::toResponse)
                .toList();
    }

    public UserResponseDTO createUser(UserRequestDTO request) {
        Objects.requireNonNull(request, "request must not be null");

        Role role = parseManagedRole(request.getRole());
        ensureEmailAvailable(request.getEmail(), null);

        User user = new User();
        user.setName(request.getName().trim());
        user.setEmail(normalizeEmail(request.getEmail()));
        user.setPassword(passwordEncoder.encode(request.getPassword()));
        user.setRole(role);
        user.setStatus(UserStatus.ACTIVE);
        user.setAuthProvider(AuthProviderType.LOCAL);
        user.setCreatedAt(LocalDateTime.now());
        user.setDeletedAt(null);

        return toResponse(saveUser(user));
    }

    public UserResponseDTO createEmployee(CreateEmployeeRequestDTO request) {
        Objects.requireNonNull(request, "request must not be null");

        ensureEmailAvailable(request.getEmail(), null);

        User user = new User();
        user.setName(request.getName().trim());
        user.setEmail(normalizeEmail(request.getEmail()));
        user.setPassword(passwordEncoder.encode(request.getPassword()));
        user.setRole(Role.EMPLOYEE);
        user.setStatus(UserStatus.ACTIVE);
        user.setAuthProvider(AuthProviderType.LOCAL);
        user.setCreatedAt(LocalDateTime.now());
        user.setDeletedAt(null);

        return toResponse(saveUser(user));
    }

    public UserResponseDTO updateUser(Long id, UpdateUserRequestDTO updatedUser) {
        if (id == null) {
            throw new IllegalArgumentException("User id must not be null");
        }
        if (updatedUser == null) {
            throw new IllegalArgumentException("Updated user must not be null");
        }

        User existingUser = findUserById(id);

        if (updatedUser.getName() != null) {
            existingUser.setName(updatedUser.getName().trim());
        }

        if (updatedUser.getEmail() != null) {
            ensureEmailAvailable(updatedUser.getEmail(), id);
            existingUser.setEmail(normalizeEmail(updatedUser.getEmail()));
        }

        if (updatedUser.getPassword() != null && !updatedUser.getPassword().isBlank()) {
            existingUser.setPassword(passwordEncoder.encode(updatedUser.getPassword()));
        }

        if (existingUser.getRole() == Role.ADMIN) {
            if (updatedUser.getRole() != null) {
                throw new ForbiddenException("Admin role cannot be changed");
            }
            return toResponse(saveUser(existingUser));
        }

        if (updatedUser.getRole() != null) {
            existingUser.setRole(parseManagedRole(updatedUser.getRole()));
        }

        return toResponse(saveUser(existingUser));
    }

    public ActionMessageResponse deactivateUser(Long id) {
        User user = findUserById(id);
        ensureAdminAccountProtected(user, "Admin account cannot be deactivated");

        if (user.getStatus() == UserStatus.DELETED) {
            throw new BadRequestException("Deleted users cannot be deactivated");
        }
        if (user.getStatus() == UserStatus.INACTIVE) {
            throw new BadRequestException("User is already inactive");
        }

        user.setStatus(UserStatus.INACTIVE);
        saveUser(user);
        return new ActionMessageResponse("User deactivated successfully");
    }

    public ActionMessageResponse activateUser(Long id) {
        User user = findUserById(id);
        ensureAdminAccountProtected(user, "Admin account cannot be reactivated through this action");

        if (user.getStatus() == UserStatus.DELETED) {
            throw new BadRequestException("Deleted users cannot be activated");
        }
        if (user.getStatus() == UserStatus.ACTIVE) {
            throw new BadRequestException("User is already active");
        }

        user.setStatus(UserStatus.ACTIVE);
        saveUser(user);
        return new ActionMessageResponse("User activated successfully");
    }

    public ActionMessageResponse deleteUser(Long id) {
        User user = findUserById(id);
        ensureAdminAccountProtected(user, "Admin account cannot be deleted");

        if (user.getStatus() == UserStatus.DELETED) {
            throw new BadRequestException("User is already deleted");
        }

        user.setStatus(UserStatus.DELETED);
        user.setDeletedAt(LocalDateTime.now());
        saveUser(user);
        return new ActionMessageResponse("User deleted successfully");
    }

    public User authenticate(String email, String password) {
        User user = findActiveUserByEmail(email);

        if (!passwordEncoder.matches(password, user.getPassword())) {
            throw new UnauthorizedException("Invalid email or password");
        }

        return user;
    }

    public GoogleSsoLoginResult processGoogleSsoUser(String name, String email) {
        String normalizedEmail = normalizeEmail(email);
        User existingUser = userRepository.findByEmail(normalizedEmail).orElse(null);

        if (existingUser != null) {
            if (existingUser.getAuthProvider() == AuthProviderType.LOCAL) {
                if (existingUser.getStatus() == UserStatus.DELETED) {
                    return new GoogleSsoLoginResult(GoogleSsoOutcome.BLOCKED, existingUser, false);
                }

                return new GoogleSsoLoginResult(GoogleSsoOutcome.LOCAL_LOGIN_ONLY, existingUser, false);
            }

            if (existingUser.getStatus() == UserStatus.DELETED) {
                return new GoogleSsoLoginResult(GoogleSsoOutcome.BLOCKED, existingUser, false);
            }

            if (existingUser.getStatus() == UserStatus.ACTIVE) {
                return new GoogleSsoLoginResult(GoogleSsoOutcome.APPROVED, existingUser, false);
            }

            return new GoogleSsoLoginResult(GoogleSsoOutcome.PENDING_APPROVAL, existingUser, false);
        }

        User user = new User();
        user.setName(resolveGoogleDisplayName(name, normalizedEmail));
        user.setEmail(normalizedEmail);
        user.setPassword(passwordEncoder.encode("google-sso-" + UUID.randomUUID()));
        user.setRole(Role.EMPLOYEE);
        user.setStatus(UserStatus.INACTIVE);
        user.setAuthProvider(AuthProviderType.GOOGLE);
        user.setCreatedAt(LocalDateTime.now());
        user.setDeletedAt(null);

        return new GoogleSsoLoginResult(GoogleSsoOutcome.PENDING_APPROVAL, saveUser(user), true);
    }

    public User findActiveUserByEmail(String email) {
        User user = userRepository.findByEmail(normalizeEmail(email))
                .orElseThrow(() -> new UnauthorizedException("Invalid email or password"));

        if (user.getStatus() != UserStatus.ACTIVE) {
            throw new UnauthorizedException("User account is not active");
        }

        return user;
    }

    public UserResponseDTO registerUser(String name, String email, String password, String role) {
        UserRequestDTO request = new UserRequestDTO();
        request.setName(name);
        request.setEmail(email);
        request.setPassword(password);
        request.setRole(role);
        return createUser(request);
    }

    public boolean hasSingleActiveAdmin() {
        return userRepository.countByRoleAndStatusNot(Role.ADMIN, UserStatus.DELETED) == 1;
    }

    @SuppressWarnings("null")
    private User saveUser(User entity) {
        User saved = userRepository.save(entity);
        Assert.notNull(saved, "JPA save returned null");
        return saved;
    }

    private User findUserById(Long id) {
        return userRepository.findById(id)
                .orElseThrow(() -> new NotFoundException("User not found with id: " + id));
    }

    private void ensureAdminAccountProtected(User user, String message) {
        if (user.getRole() == Role.ADMIN) {
            throw new ForbiddenException(message);
        }
    }

    private void ensureEmailAvailable(String email, Long currentUserId) {
        String normalizedEmail = normalizeEmail(email);
        userRepository.findByEmail(normalizedEmail)
                .filter(user -> currentUserId == null || !user.getId().equals(currentUserId))
                .ifPresent(user -> {
                    throw new ConflictException("User already exists with this email");
                });
    }

    private String normalizeEmail(String email) {
        return email.trim().toLowerCase(Locale.ROOT);
    }

    private Role parseManagedRole(String role) {
        try {
            Role parsedRole = Role.valueOf(role.trim().toUpperCase(Locale.ROOT));
            if (parsedRole == Role.ADMIN) {
                throw new ForbiddenException("Only one existing admin is allowed");
            }
            return parsedRole;
        } catch (IllegalArgumentException ex) {
            throw new BadRequestException("Role must be MANAGER or EMPLOYEE");
        }
    }

    private UserResponseDTO toResponse(User user) {
        return new UserResponseDTO(
                user.getId(),
                user.getName(),
                user.getEmail(),
                user.getRole().name(),
                user.getStatus().name(),
                user.getAuthProvider().name(),
                user.getCreatedAt().format(RESPONSE_TIME_FORMATTER));
    }

    private String resolveGoogleDisplayName(String name, String normalizedEmail) {
        if (name != null && !name.isBlank()) {
            return name.trim();
        }

        int atIndex = normalizedEmail.indexOf('@');
        if (atIndex > 0) {
            return normalizedEmail.substring(0, atIndex);
        }

        return normalizedEmail;
    }

    public record GoogleSsoLoginResult(GoogleSsoOutcome outcome, User user, boolean newlyCreated) {
    }

    public enum GoogleSsoOutcome {
        APPROVED,
        PENDING_APPROVAL,
        LOCAL_LOGIN_ONLY,
        BLOCKED
    }
}

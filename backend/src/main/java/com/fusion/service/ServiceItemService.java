package com.fusion.service;

import com.fusion.dto.service.ServiceItemRequest;
import com.fusion.dto.service.ServiceItemResponse;
import com.fusion.entity.ServiceItem;
import com.fusion.entity.User;
import com.fusion.entity.enums.Role;
import com.fusion.entity.enums.SkillCategory;
import com.fusion.repository.ServiceItemRepository;
import com.fusion.repository.UserRepository;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Optional;

@Service
public class ServiceItemService {

    private final ServiceItemRepository serviceItemRepository;
    private final UserRepository userRepository;
    private final CurrentUserService currentUserService;

    public ServiceItemService(
            ServiceItemRepository serviceItemRepository,
            UserRepository userRepository,
            CurrentUserService currentUserService) {
        this.serviceItemRepository = serviceItemRepository;
        this.userRepository = userRepository;
        this.currentUserService = currentUserService;
    }

    @Transactional(readOnly = true)
    public List<ServiceItemResponse> list(SkillCategory category, boolean includeAll) {
        boolean showInactive = includeAll && isAdmin();
        List<ServiceItem> items;
        if (showInactive && category != null) {
            items = serviceItemRepository.findBySkillCategory(category);
        } else if (showInactive) {
            items = serviceItemRepository.findAll();
        } else if (category != null) {
            items = serviceItemRepository.findByActiveTrueAndSkillCategory(category);
        } else {
            items = serviceItemRepository.findByActiveTrue();
        }
        return items.stream().map(this::toResponse).toList();
    }

    @Transactional
    public ServiceItemResponse create(ServiceItemRequest request) {
        requireAdmin();
        ServiceItem item = ServiceItem.builder()
                .title(request.getTitle())
                .skillCategory(request.getSkillCategory())
                .description(request.getDescription())
                .basePrice(request.getBasePrice())
                .estimatedDurationMinutes(request.getEstimatedDurationMinutes())
                .active(request.getActive() == null || request.getActive())
                .build();
        return toResponse(serviceItemRepository.save(item));
    }

    @Transactional
    public ServiceItemResponse update(Long id, ServiceItemRequest request) {
        requireAdmin();
        ServiceItem item = serviceItemRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Service not found"));
        item.setTitle(request.getTitle());
        item.setSkillCategory(request.getSkillCategory());
        item.setDescription(request.getDescription());
        item.setBasePrice(request.getBasePrice());
        item.setEstimatedDurationMinutes(request.getEstimatedDurationMinutes());
        if (request.getActive() != null) {
            item.setActive(request.getActive());
        }
        return toResponse(serviceItemRepository.save(item));
    }

    @Transactional
    public void delete(Long id) {
        requireAdmin();
        if (!serviceItemRepository.existsById(id)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Service not found");
        }
        serviceItemRepository.deleteById(id);
    }

    private void requireAdmin() {
        User currentUser = currentUserService.requireCurrentUser();
        if (currentUser.getRole() != Role.COOP_ADMIN) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only coop admins can manage services");
        }
    }

    private boolean isAdmin() {
        return currentUser().map(user -> user.getRole() == Role.COOP_ADMIN).orElse(false);
    }

    private Optional<User> currentUser() {
        var authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication == null || !(authentication.getPrincipal() instanceof UserDetails userDetails)) {
            return Optional.empty();
        }
        return userRepository.findByEmail(userDetails.getUsername());
    }

    private ServiceItemResponse toResponse(ServiceItem item) {
        return new ServiceItemResponse(
                item.getId(),
                item.getTitle(),
                item.getSkillCategory(),
                item.getDescription(),
                item.getBasePrice(),
                item.getEstimatedDurationMinutes(),
                item.getActive());
    }
}

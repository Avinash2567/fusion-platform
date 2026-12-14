package com.fusion.controller;

import com.fusion.dto.service.ServiceItemRequest;
import com.fusion.dto.service.ServiceItemResponse;
import com.fusion.entity.enums.SkillCategory;
import com.fusion.service.ServiceItemService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/v1/services")
public class ServiceItemController {

    private final ServiceItemService serviceItemService;

    public ServiceItemController(ServiceItemService serviceItemService) {
        this.serviceItemService = serviceItemService;
    }

    @GetMapping
    public ResponseEntity<List<ServiceItemResponse>> list(
            @RequestParam(required = false) SkillCategory category,
            @RequestParam(defaultValue = "false") boolean includeAll) {
        return ResponseEntity.ok(serviceItemService.list(category, includeAll));
    }

    @PostMapping
    public ResponseEntity<ServiceItemResponse> create(@Valid @RequestBody ServiceItemRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(serviceItemService.create(request));
    }

    @PutMapping("/{id}")
    public ResponseEntity<ServiceItemResponse> update(
            @PathVariable Long id,
            @Valid @RequestBody ServiceItemRequest request) {
        return ResponseEntity.ok(serviceItemService.update(id, request));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        serviceItemService.delete(id);
        return ResponseEntity.noContent().build();
    }
}

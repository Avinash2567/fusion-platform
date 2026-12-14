package com.fusion.controller;

import com.fusion.dto.review.CreateReviewRequest;
import com.fusion.dto.review.ReviewResponse;
import com.fusion.service.ReviewService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/v1/reviews")
public class ReviewController {

    private final ReviewService reviewService;

    public ReviewController(ReviewService reviewService) {
        this.reviewService = reviewService;
    }

    @PostMapping
    public ResponseEntity<ReviewResponse> create(@Valid @RequestBody CreateReviewRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(reviewService.create(request));
    }

    @GetMapping("/worker/{workerId}")
    public ResponseEntity<List<ReviewResponse>> listForWorker(@PathVariable Long workerId) {
        return ResponseEntity.ok(reviewService.listForWorker(workerId));
    }

    @GetMapping("/my")
    public ResponseEntity<List<ReviewResponse>> listMine() {
        return ResponseEntity.ok(reviewService.listMine());
    }
}

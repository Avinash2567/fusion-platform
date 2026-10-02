package com.fusion.dto.ai;

public class DisputeSummaryResponse {
    private String issue;
    private String bookingDetails;
    private String customerSide;
    private String workerSide;
    private String unresolvedPoints;
    private String suggestedFactsForReview;
    private String rawSummary;

    public DisputeSummaryResponse() {}

    public DisputeSummaryResponse(String issue, String bookingDetails, String customerSide,
                                  String workerSide, String unresolvedPoints, String suggestedFactsForReview,
                                  String rawSummary) {
        this.issue = issue;
        this.bookingDetails = bookingDetails;
        this.customerSide = customerSide;
        this.workerSide = workerSide;
        this.unresolvedPoints = unresolvedPoints;
        this.suggestedFactsForReview = suggestedFactsForReview;
        this.rawSummary = rawSummary;
    }

    public String getIssue() { return issue; }
    public void setIssue(String issue) { this.issue = issue; }
    public String getBookingDetails() { return bookingDetails; }
    public void setBookingDetails(String bookingDetails) { this.bookingDetails = bookingDetails; }
    public String getCustomerSide() { return customerSide; }
    public void setCustomerSide(String customerSide) { this.customerSide = customerSide; }
    public String getWorkerSide() { return workerSide; }
    public void setWorkerSide(String workerSide) { this.workerSide = workerSide; }
    public String getUnresolvedPoints() { return unresolvedPoints; }
    public void setUnresolvedPoints(String unresolvedPoints) { this.unresolvedPoints = unresolvedPoints; }
    public String getSuggestedFactsForReview() { return suggestedFactsForReview; }
    public void setSuggestedFactsForReview(String suggestedFactsForReview) { this.suggestedFactsForReview = suggestedFactsForReview; }
    public String getRawSummary() { return rawSummary; }
    public void setRawSummary(String rawSummary) { this.rawSummary = rawSummary; }
}

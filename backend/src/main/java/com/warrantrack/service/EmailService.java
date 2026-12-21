package com.warrantrack.service;

import com.warrantrack.exception.BadRequestException;
import com.warrantrack.model.enums.WarrantyReminderMilestone;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.mail.MailException;
import org.springframework.stereotype.Service;

import jakarta.mail.internet.MimeMessage;
import jakarta.mail.MessagingException;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;

@Service
public class EmailService {
    private static final Logger log = LoggerFactory.getLogger(EmailService.class);
    private static final DateTimeFormatter EMAIL_DATE_FORMATTER = DateTimeFormatter.ofPattern("MMMM d, yyyy");

    private final ObjectProvider<JavaMailSender> mailSenderProvider;

    @Value("${spring.mail.username:}")
    private String mailUsername;

    @Value("${app.frontend-url:http://localhost:5173}")
    private String frontendUrl;

    public EmailService(ObjectProvider<JavaMailSender> mailSenderProvider) {
        this.mailSenderProvider = mailSenderProvider;
    }

    public boolean sendOtpEmail(String toEmail, String otp, String purpose) {
        JavaMailSender mailSender = mailSenderProvider.getIfAvailable();

        if (mailUsername == null || mailUsername.isBlank() || mailSender == null) {
            log.error("SMTP is not configured. Cannot send {} email to {}", purpose, toEmail);
            return false;
        }

        try {
            MimeMessage message = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(message, true, "UTF-8");

            helper.setFrom(mailUsername);
            helper.setTo(toEmail);
            helper.setSubject("WarranTrack Verification Code: " + otp);

            String html = """
                <div style="font-family: Arial, sans-serif; max-width: 500px; margin: 0 auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 12px; background: #ffffff;">
                    <h2 style="color: #4f46e5; margin-top: 0;">WarranTrack Verification</h2>
                    <p style="color: #334155; font-size: 15px;">Your one-time verification code is:</p>
                    <div style="background: #f8fafc; border: 1px dashed #cbd5e1; padding: 18px; border-radius: 8px; text-align: center; margin: 20px 0;">
                        <span style="font-family: monospace; font-size: 32px; font-weight: bold; letter-spacing: 6px; color: #1e293b;">%s</span>
                    </div>
                    <p style="color: #64748b; font-size: 13px; line-height: 1.5;">
                        This code is valid for 5 minutes and single-use.<br/>
                        If you did not request this verification code, please disregard this email.
                    </p>
                </div>
            """.formatted(otp);

            helper.setText(html, true);
            mailSender.send(message);
            log.info("✅ Verification email successfully sent to {}", toEmail);
            return true;
        } catch (MessagingException | MailException e) {
            String cause = e.getCause() != null ? e.getCause().getMessage() : e.getMessage();
            log.error("SMTP failed to send email to {}: {}. Root cause: {}", toEmail, e.getMessage(), cause);
            return false;
        }
    }

    public boolean sendPasswordResetOtpEmail(String toEmail, String otp) {
        JavaMailSender mailSender = mailSenderProvider.getIfAvailable();

        if (mailUsername == null || mailUsername.isBlank() || mailSender == null) {
            log.warn("SMTP not configured. Password reset OTP could not be sent to primary email {}", toEmail);
            return false;
        }

        try {
            MimeMessage message = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(message, true, "UTF-8");

            helper.setFrom(mailUsername);
            helper.setTo(toEmail);
            helper.setSubject("WarranTrack Password Reset Code: " + otp);

            String html = """
                <div style="font-family: Arial, sans-serif; max-width: 500px; margin: 0 auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 12px; background: #ffffff;">
                    <h2 style="color: #4f46e5; margin-top: 0;">WarranTrack Password Reset</h2>
                    <p style="color: #334155; font-size: 15px;">You requested a password reset for your WarranTrack account.</p>
                    <p style="color: #334155; font-size: 14px;">Your 6-digit verification code is:</p>
                    <div style="background: #f8fafc; border: 1px dashed #cbd5e1; padding: 18px; border-radius: 8px; text-align: center; margin: 20px 0;">
                        <span style="font-family: monospace; font-size: 32px; font-weight: bold; letter-spacing: 6px; color: #1e293b;">%s</span>
                    </div>
                    <p style="color: #64748b; font-size: 13px; line-height: 1.5;">
                        This code is valid for <strong>5 minutes</strong> and single-use.<br/>
                        For security reasons, password reset codes are sent <strong>only to your primary registered account email address</strong>.<br/>
                        If you did not request this verification code, your account is safe and you can safely disregard this email.
                    </p>
                </div>
            """.formatted(otp);

            helper.setText(html, true);
            mailSender.send(message);
            log.info("✅ Password reset OTP email successfully sent to primary email {}", toEmail);
            return true;
        } catch (MessagingException | MailException e) {
            String cause = e.getCause() != null ? e.getCause().getMessage() : e.getMessage();
            log.error("SMTP failed to send password reset OTP to {}: {}. Root cause: {}", toEmail, e.getMessage(), cause);
            return false;
        }
    }

    public boolean sendPasswordResetEmail(String toEmail, String resetToken) {
        JavaMailSender mailSender = mailSenderProvider.getIfAvailable();

        if (mailUsername == null || mailUsername.isBlank() || mailSender == null) {
            log.error("❌ SMTP is not configured. Cannot send password reset email to {}", toEmail);
            throw new BadRequestException("SMTP mail service is not configured. Please set spring.mail.username and password in application.yml.");
        }

        try {
            MimeMessage message = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(message, true, "UTF-8");

            helper.setFrom(mailUsername);
            helper.setTo(toEmail);
            helper.setSubject("WarranTrack Password Reset Token");

            String html = """
                <div style="font-family: Arial, sans-serif; max-width: 500px; margin: 0 auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 12px; background: #ffffff;">
                    <h2 style="color: #4f46e5; margin-top: 0;">WarranTrack Password Reset</h2>
                    <p style="color: #334155; font-size: 15px;">You requested a password reset for your WarranTrack account.</p>
                    <p style="color: #334155; font-size: 14px;">Your reset token is:</p>
                    <div style="background: #f8fafc; border: 1px dashed #cbd5e1; padding: 18px; border-radius: 8px; text-align: center; margin: 20px 0;">
                        <span style="font-family: monospace; font-size: 20px; font-weight: bold; color: #1e293b; word-break: break-all;">%s</span>
                    </div>
                    <p style="color: #64748b; font-size: 13px; line-height: 1.5;">
                        This token is valid for 15 minutes.<br/>
                        Enter this token on the reset password screen to complete your password reset.<br/>
                        If you did not request this, you can safely ignore this email.
                    </p>
                </div>
            """.formatted(resetToken);

            helper.setText(html, true);
            mailSender.send(message);
            log.info("✅ Password reset email successfully sent to {}", toEmail);
            return true;
        } catch (Exception e) {
            log.error("⚠️ SMTP failed to send password reset email to {}: {}", toEmail, e.getMessage(), e);
            throw new BadRequestException("Failed to send password reset email to " + toEmail + ". SMTP error: " + e.getMessage());
        }
    }

    /**
     * Sends a branded warranty expiry reminder or expiration notice email to the customer.
     */
    public boolean sendWarrantyExpiryReminderEmail(
            String toEmail,
            String customerName,
            String productName,
            String retailerName,
            String serialNumber,
            LocalDate expiryDate,
            WarrantyReminderMilestone milestone
    ) {
        JavaMailSender mailSender = mailSenderProvider.getIfAvailable();
        if (toEmail == null || toEmail.isBlank() || milestone == null || expiryDate == null) {
            return false;
        }
        if (mailUsername == null || mailUsername.isBlank() || mailSender == null) {
            log.warn("SMTP is not configured. Skipping warranty {} email to {}", milestone.name(), toEmail);
            return false;
        }

        String safeCustomer = escapeHtml(customerName != null && !customerName.isBlank() ? customerName : "Valued Customer");
        String safeProduct = escapeHtml(productName != null && !productName.isBlank() ? productName : "Registered Product");
        String safeRetailer = escapeHtml(retailerName != null && !retailerName.isBlank() ? retailerName : "Authorized Retailer");
        String formattedDate = escapeHtml(expiryDate.format(EMAIL_DATE_FORMATTER));
        String warrantiesUrl = (frontendUrl != null ? frontendUrl.replaceAll("/+$", "") : "http://localhost:5173") + "/customer/warranties";

        boolean isExpired = milestone == WarrantyReminderMilestone.EXPIRED;
        String subject;
        String badgeText;
        String headline;
        String summaryCopy;

        switch (milestone) {
            case DAYS_30 -> {
                subject = "WarranTrack Reminder: Warranty for " + productName + " expires in 30 days";
                badgeText = "30 Days Remaining";
                headline = "Your warranty expires in 30 days";
                summaryCopy = "Your digital warranty coverage is entering its final month. Review your coverage terms or file any needed service claims before coverage ends.";
            }
            case DAYS_7 -> {
                subject = "WarranTrack Reminder: Warranty for " + productName + " expires in 7 days";
                badgeText = "7 Days Remaining";
                headline = "Only 7 days left on your warranty";
                summaryCopy = "Your warranty coverage expires in one week. If you are experiencing any hardware or performance issues, submit a claim before the coverage deadline.";
            }
            case DAYS_1 -> {
                subject = "WarranTrack Urgent: Warranty for " + productName + " expires tomorrow";
                badgeText = "Expires Tomorrow";
                headline = "Your warranty expires tomorrow";
                summaryCopy = "Tomorrow is the final inclusive day of your digital warranty coverage. Any service claims must be submitted on or before the expiry date.";
            }
            default -> {
                subject = "WarranTrack Notice: Warranty for " + productName + " has expired";
                badgeText = "Coverage Expired";
                headline = "Your digital warranty has expired";
                summaryCopy = "The coverage period for this product has ended. Your verified digital record and past claim history remain safely archived in your WarranTrack wallet.";
            }
        }

        String badgeBg = isExpired ? "#FEE2E2" : "#FFB020";
        String badgeColor = isExpired ? "#991B1B" : "#142344";
        String serialRow = (serialNumber != null && !serialNumber.isBlank())
                ? "<tr><td style=\"padding:6px 0;color:#556585;font-size:13px;\">Serial Number</td><td style=\"padding:6px 0;color:#142344;font-size:13px;font-weight:700;text-align:right;font-family:monospace;\">" + escapeHtml(serialNumber) + "</td></tr>"
                : "";

        String html = """
            <div style="font-family: Arial, sans-serif; max-width: 560px; margin: 0 auto; background: #FAF3E3; border: 1px solid #E0CFAF; border-radius: 20px; overflow: hidden;">
                <div style="background: #142344; padding: 24px 28px; color: #FAF3E3;">
                    <div style="font-size: 12px; font-weight: 800; letter-spacing: 0.14em; text-transform: uppercase; color: #FFB020; margin-bottom: 10px;">
                        WarranTrack
                    </div>
                    <span style="display: inline-block; padding: 4px 12px; border-radius: 999px; background: %s; color: %s; font-size: 11px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.05em;">
                        %s
                    </span>
                    <h2 style="margin: 12px 0 4px 0; font-size: 22px; color: #FAF3E3;">%s</h2>
                    <p style="margin: 0; font-size: 13px; color: #C4CEDF;">Hello %s, here is an update on your registered warranty.</p>
                </div>
                <div style="padding: 24px 28px; color: #142344;">
                    <p style="margin: 0 0 18px 0; font-size: 14px; line-height: 1.6; color: #36486B;">%s</p>
                    <div style="background: #F3E5C6; border: 1px solid #E0CFAF; border-radius: 14px; padding: 16px 18px; margin-bottom: 20px;">
                        <table style="width: 100%%; border-collapse: collapse;">
                            <tr>
                                <td style="padding: 6px 0; color: #556585; font-size: 13px;">Product</td>
                                <td style="padding: 6px 0; color: #142344; font-size: 13px; font-weight: 700; text-align: right;">%s</td>
                            </tr>
                            <tr>
                                <td style="padding: 6px 0; color: #556585; font-size: 13px;">Retailer</td>
                                <td style="padding: 6px 0; color: #142344; font-size: 13px; font-weight: 700; text-align: right;">%s</td>
                            </tr>
                            %s
                            <tr>
                                <td style="padding: 6px 0; color: #556585; font-size: 13px;">Expiry Date (Inclusive)</td>
                                <td style="padding: 6px 0; color: #142344; font-size: 13px; font-weight: 700; text-align: right;">%s</td>
                            </tr>
                        </table>
                    </div>
                    <div style="text-align: center;">
                        <a href="%s" style="display: inline-block; padding: 12px 24px; border-radius: 999px; background: #FFB020; color: #142344; text-decoration: none; font-size: 13px; font-weight: 800;">
                            View My Digital Warranties
                        </a>
                    </div>
                </div>
                <div style="padding: 14px 28px; background: #EFE2C8; border-top: 1px solid #E0CFAF; text-align: center; font-size: 11px; color: #556585;">
                    Automated warranty coverage alert from WarranTrack.
                </div>
            </div>
        """.formatted(
                badgeBg,
                badgeColor,
                escapeHtml(badgeText),
                escapeHtml(headline),
                safeCustomer,
                escapeHtml(summaryCopy),
                safeProduct,
                safeRetailer,
                serialRow,
                formattedDate,
                escapeHtml(warrantiesUrl)
        );

        try {
            MimeMessage message = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(message, true, "UTF-8");
            helper.setFrom(mailUsername);
            helper.setTo(toEmail);
            helper.setSubject(subject);
            helper.setText(html, true);
            mailSender.send(message);
            log.info("Warranty {} email sent to {} for {}", milestone.name(), toEmail, productName);
            return true;
        } catch (MessagingException | MailException e) {
            String cause = e.getCause() != null ? e.getCause().getMessage() : e.getMessage();
            log.error("SMTP failed to send warranty {} email to {}: {}. Root cause: {}", milestone.name(), toEmail, e.getMessage(), cause);
            return false;
        }
    }

    private String escapeHtml(String value) {
        if (value == null) {
            return "";
        }
        return value
                .replace("&", "&amp;")
                .replace("<", "&lt;")
                .replace(">", "&gt;")
                .replace("\"", "&quot;")
                .replace("'", "&#39;");
    }
}


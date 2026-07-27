# SkillSwap Requirements - Quick Pass Starter

## 1. Top 5 Explicit Requirements
1. Learners can browse providers by category and view profiles with ratings.
2. Learners can book time slots and pay through the platform.
3. Providers can set their own availability, pricing, and service descriptions.
4. Platform deducts a 15% commission on provider earnings.
5. System must support 5-city expansion within 6 months while serving thousands of active users.

## 2. Top 2 Ambiguities
1. **Cancellation Policy Structure**: Spec states "provider's cancellation policy applies", but does not define whether policies are structured enum rules (e.g. 24h free cancellation) or unparsed free-text descriptions.
2. **Double-Booking & Time Slot Lock Mechanics**: Spec does not clarify whether selecting a time slot temporarily locks it during payment checkout, or if it auto-confirms upon payment completion.

## 3. Top 1 Question for Product Manager
- *"Does the 15% platform commission apply flat across all service categories and provider tiers, or is it configurable per category/city?"*

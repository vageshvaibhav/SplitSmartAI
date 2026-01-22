
# SplitSmart AI: Go-Live Master Checklist

Follow this checklist to move from development to the App Stores.

## Phase 1: Accounts & Identity
- [ ] Create Google Play Console Account ($25 one-time).
- [ ] Create Apple Developer Account ($99/year).
- [ ] Reserve the name "SplitSmart AI" on both stores.
- [ ] Ensure Bundle ID `com.splitsmart.app` is consistent across Xcode and Play Console.

## Phase 2: Branding Assets
- [ ] **App Icon:** 1024x1024 PNG (No transparency for iOS).
- [ ] **Android Feature Graphic:** 1024x500 PNG.
- [ ] **Screenshots:** 
    - At least 4 Phone screenshots (1242 x 2688 px).
    - Capture: Global Balance, AI Receipt Parsing, Multi-Group List, Settle View.

## Phase 3: Android Build
1. Run `npx cap add android`.
2. Run `npx cap sync android`.
3. Open Android Studio: `npx cap open android`.
4. **Build > Generate Signed Bundle** (.aab).
5. Upload to Google Play Console (Production Track).

## Phase 4: Apple Build
1. Run `npx cap add ios`.
2. Run `npx cap sync ios`.
3. Open Xcode: `npx cap open ios`.
4. Set "Team" in Signing & Capabilities.
5. Set "Version" to `1.2.0` and "Build" to `1`.
6. **Product > Archive**.
7. **Distribute App** via App Store Connect.

## Phase 5: Submission Questionnaire
- [ ] **Content Rating:** Select "Everyone".
- [ ] **AI Disclosure:** If asked, state that the app uses an LLM for parsing user-provided text locally to improve UX, not for generating prohibited content.
- [ ] **Data Safety:** Declare NO data is shared with third parties.
- [ ] **Privacy Policy:** Required link to your privacy policy.

import { createContext, useContext, useEffect, useState } from 'react';
import { formatDate } from '../utils/dates';

const LANG_KEY = 'krishiconnect_lang';
const LEGACY_LANG_KEY = 'verdant_lang';

export const TRANSLATIONS = {
  en: {
    brandSubtitle: 'Local Farmer Market Information System',
    navMarketplace: 'Marketplace',
    navPriceBoard: 'Daily Price Board',
    navPriceTrends: 'Price Trends',
    navLogin: 'Farmer Login',
    navRegister: 'Register',
    navDashboard: 'Farmer Dashboard',
    navLogout: 'Logout',
    navLoginShort: 'Login',
    backToMarketplace: 'Back to Marketplace',

    heroBadge: 'KrishiConnect • Direct Farm-to-Consumer Market Board',
    heroTitle: 'Fresh Local Harvests, Direct From Farmers',
    heroSubtitle:
      'Browse real-time crop availability, transparent farm-gate prices, and connect directly with local growers—no middlemen.',
    searchPlaceholder: 'Search by crop name, farmer name, or market location...',
    inStockOnly: 'In Stock Only',
    allMarketLocations: 'All Market Locations',
    sortNewest: 'Newest',
    sortPriceAsc: 'Price: Low to High',
    sortPriceDesc: 'Price: High to Low',
    listingSingular: 'listing',
    listingPlural: 'listings',
    loading: 'Loading...',
    noCropsTitle: 'No matching crops found',
    noCropsDesc:
      'Try clearing your search or adjusting the category, stock, and market location filters.',
    resetFilters: 'Reset Filters',
    tryAgain: 'Try Again',

    catAll: 'All',
    catVegetables: 'Vegetables',
    catFruits: 'Fruits',
    catGrains: 'Grains & Pulses',
    catCoffee: 'Coffee & Plantation',
    catLeafy: 'Leafy Greens',
    catSpices: 'Spices & Herbs',

    statusAvailable: 'Available',
    statusLimited: 'Limited Stock',
    statusSoldOut: 'Sold Out',

    availableLabel: 'Available:',
    harvestedLabel: 'Harvested:',
    contactFarmer: 'Contact Farmer',

    currentPrice: 'Current Price',
    availableQty: 'Available Qty',
    harvestDate: 'Harvest Date',
    localGrower: 'Local Grower',
    stallTimings: 'Stall Timings',
    getDirections: 'Get Directions',
    callFarmer: 'Call Farmer',
    whatsapp: 'WhatsApp',
    copyPhoneNumber: 'Copy Phone Number',
    copied: 'Copied!',

    priceBoardTitle: 'Daily Market Price Board',
    priceBoardSubtitle:
      'Compare live crop prices, available quantities, and local farmer markets side by side.',
    filterPlaceholder: 'Filter crop, farmer, or market...',
    allCategories: 'All Categories',
    colCrop: 'Crop',
    colCategory: 'Category',
    colPrice: 'Price',
    colQty: 'Available Qty',
    colMarket: 'Market Location',
    colFarmer: 'Farmer',
    colStatus: 'Status',
    colAction: 'Action',
    contactShort: 'Contact',
    ratesRangeLabel: 'Lowest – Highest',
    ratesListingsLabel: 'Listings',
    ratesMarketsLabel: 'Markets',
    ratesTotalQtyLabel: 'Total quantity',
    ratesLastUpdatedLabel: 'Last updated',
    ratesViewListingBtn: 'View {count} listing',
    ratesViewListingsBtn: 'View {count} listings',
    ratesHideListingsBtn: 'Hide listings',

    trendsTitle: 'Market Price Trends',
    trendsSubtitle:
      'Daily median prices and min–max ranges from farmer reports across local markets.',
    selectCrop: 'Select Crop',
    marketLocation: 'Market Location',
    allMarkets: 'All Markets',
    timeWindowLabel: 'Time Window',
    days7Label: '7 Days',
    days14Label: '14 Days',
    days30Label: '30 Days',
    trendsReliabilityNote:
      'Based on prices reported by farmers; fewer reports mean less reliable trends.',
    latestMedianLabel: 'Latest Median',
    periodChangeLabel: 'Period Change',
    totalReportsLabel: 'Number of Reports',
    lastReportDateLabel: 'Last Report Date',
    medianPriceLabel: 'Daily Median',
    minMaxRangeLabel: 'Min–Max Range',
    reportSingular: 'report',
    reportPlural: 'reports',
    trendChartTitle: 'Reported Price Trend',
    trendChartSubtitle:
      'Solid green line shows daily median price; shaded band shows daily min–max range.',
    insufficientDataTitle: 'Not enough data to show a trend',
    insufficientDataDesc:
      'At least 3 price reports across 3 different days are needed for this selection. Try a wider day window or choose All Markets.',
    noReportsTitle: 'No price reports available',
    noReportsDesc: 'No farmer price reports have been recorded yet for this selection.',
    trendsLoadError: 'Could not load price trend data.',
    dayWindowSummary: 'Over last {days} days',
    fromFirstToLatest: 'First to latest day',
    footerTagline: 'Direct farm-to-consumer pricing, availability & reported price trends',

    welcomePrefix: 'Welcome,',
    seePriceTrendsBtn: 'See price trends',
    addNewCropBtn: 'Add New Crop',
    myCropListings: 'My Crop Listings',
    profileSettings: 'Profile Settings',
    editBtn: 'Edit',
    deleteBtn: 'Delete',
    saveChangesBtn: 'Save Changes',
    cancelBtn: 'Cancel',
    addCropBtn: 'Add Crop',
    farmerLoginTitle: 'Farmer Login',
    farmerLoginSubtitle: 'Sign in to manage your KrishiConnect listings',
    registerTitle: 'Register as a Local Farmer',
    registerSubtitle:
      'List your harvests on KrishiConnect, update daily prices, and connect directly with local buyers.',
    signInBtn: 'Sign In',
    createAccountBtn: 'Create Farmer Account',

    loadingContactDetails: 'Loading contact details...',
    contactLoadError: 'Could not load farmer contact details.',
    copyPhoneFailed: 'Could not copy phone number',
    passwordMinLengthError: 'Password must be at least 8 characters long.',
    passwordPlaceholder8: 'At least 8 characters',
    changePasswordTitle: 'Change Password',
    changePasswordSubtitle: 'Update your account password. Use at least 8 characters.',
    currentPasswordLabel: 'Current Password',
    newPasswordLabel: 'New Password',
    confirmNewPasswordLabel: 'Confirm New Password',
    currentPasswordPlaceholder: 'Enter current password',
    newPasswordPlaceholder: 'At least 8 characters',
    confirmNewPasswordPlaceholder: 'Re-enter new password',
    updatePasswordBtn: 'Update Password',
    updatingPasswordBtn: 'Updating...',
    passwordMismatchError: 'New passwords do not match.',
    passwordUpdatedSuccess: 'Password updated successfully.',
    passwordUpdateFailed: 'Failed to update password.',
    notUpdatedForDays: 'Not updated for {days} days',
    updateBtn: 'Update',
    markSoldOutBtn: 'Mark sold out',
    backInStockBtn: 'Back in stock',
    priceOutlierPrompt: 'Typical price is {price} per {unit}. Are you sure?',
    confirmPriceBtn: 'Yes, save price',
    priceLabel: 'Price',
    qtyLabel: 'Qty',
    quickUpdateSuccess: 'Listing updated',
    quickUpdateFailed: 'Could not update listing',
    priceBoardLoadError: 'Unable to load daily price board.',
    myCropsLoadError: 'Unable to load your crop listings.',
    loadErrorTitle: 'Unable to load data',
    marketplaceLoadErrorTitle: 'Unable to load marketplace',

    cropLabelField: 'Crop',
    selectCropPlaceholder: 'Select a crop...',
    searchCropInputPlaceholder: 'Search crop in English or Kannada...',
    otherCropOption: 'Other crop (enter manually)',
    customCropNameLabel: 'Custom Crop Name',
    customCropNamePlaceholder: 'e.g. Jackfruit',
    noMatchingCatalogCrops: 'No matching crops found',
    selectMarketPlaceholder: 'Select market location...',
    otherMarketOption: 'Other market (enter manually)',
    otherMarketPlaceholder: 'Enter village or market name',
    catalogAutoFilledHint: 'Category and unit auto-filled from catalog',
    categoryLabel: 'Category',
    priceRupeeLabel: 'Price (₹)',
    quantityLabel: 'Quantity',
    unitLabel: 'Unit',
    availabilityStatusLabel: 'Availability Status',
    harvestDateLabel: 'Harvest Date',
    marketLocationLabel: 'Market Location',
    descriptionOptionalLabel: 'Description (Optional)',
    descriptionPlaceholder: 'Grade, variety, or harvest notes...',
    savingBtn: 'Saving...',
    validationSelectCrop: 'Please select a crop or enter a custom crop name.',
    validationSelectMarket: 'Please select or enter a market location.',

    shareBtn: 'Share',
    shareListingBtn: 'Share Listing',
    shareListingSummary: 'Fresh {crop} at {price}/{unit} - {market}',
    shareListingText: 'Fresh {crop} at {price}/{unit} - {market}: {url}',
    listingNotFoundTitle: 'Listing not found',
    listingNotFoundDesc: 'This crop listing may have been removed or the link is invalid.',
    listingLoadErrorTitle: 'Unable to load listing',
    listingLoadErrorDesc: 'Could not load this crop listing. Please try again.',
    listingDescriptionLabel: 'Description',
    staleBannerTitle: 'Some of your listings need confirmation',
    staleBannerDesc:
      '{count} listing(s) have not been updated in over 3 days. Confirm they are still available at the listed price.',
    staleBannerHiddenNote:
      '{hidden} hidden from public views (not updated for {days}+ days).',
    hiddenFromBuyersBadge: 'Hidden from buyers',
    confirmStillAvailableBtn: 'Confirm still available',
    confirmingBtn: 'Confirming...',
    confirmAllBtn: 'Confirm all',
    confirmSuccess: 'Listing confirmed as still available',
    confirmAllSuccess: 'Confirmed {count} listing(s) as still available',
    confirmFailed: 'Could not confirm listing',

    unitKg: 'kg',
    unitQuintal: 'quintal',
    unitDozen: 'dozen',
    unitBunch: 'bunch',
    unitLitre: 'litre',

    brandName: 'KrishiConnect',
    logoAlt: 'KrishiConnect logo',
    primaryNavAria: 'Primary navigation',
    toggleMenuAria: 'Toggle navigation menu',
    languageSelectorAria: 'Language selector',
    closeNotificationAria: 'Close notification',
    closeModalAria: 'Close modal',
    selectPlaceholder: 'Select...',
    filterByMarketAria: 'Filter by market location',
    sortCropsAria: 'Sort crops',
    filterByCategoryAria: 'Filter by category',

    marketplaceLoadErrorDesc: 'Failed to load crop listings.',
    whatsappMessage:
      'Hello {farmer}, I saw your {crop} listing ({price}/{unit}) at {market} on KrishiConnect.',
    copiedPhoneToast: 'Copied! {phone}',

    fullNameLabel: 'Full Name',
    fullNamePlaceholder: 'e.g. Ramesh Gowda',
    phoneNumberLabel: 'Phone Number',
    phonePlaceholder: 'e.g. 9845012345',
    passwordLabel: 'Password',
    passwordPlaceholder: 'Enter your password',
    signingInBtn: 'Signing in...',
    loginSuccessToast: 'Welcome back to your KrishiConnect Dashboard!',
    loginFailedError: 'Invalid credentials.',
    invalidPhoneError: 'Please enter a valid 10-digit phone number.',
    invalidPhoneDetailedError: 'Enter a valid 10-digit mobile number (e.g. 9845012345).',
    passwordRequiredError: 'Please enter your password.',
    demoAccountPrefix: 'Demo farmer account:',
    newHerePrompt: 'New here?',
    createAccountLink: 'Create a farmer account',
    creatingAccountBtn: 'Creating Account...',
    registerSuccessToast: 'Farmer account created! Welcome to KrishiConnect.',
    registerFailedError: 'Registration failed.',
    alreadyRegisteredPrompt: 'Already registered?',
    signInHereLink: 'Sign in here',

    stallFromLabel: 'From',
    stallToLabel: 'To',
    validationStallTimingsRequired: 'Please enter both opening and closing stall timings.',
    validationStallTimingsOrder: 'Closing time must be after opening time.',

    noFarmerCropsTitle: 'No crop listings yet',
    noFarmerCropsDesc:
      'Add your first harvest listing so local buyers can see your live prices and contact you.',
    profileSettingsSubtitle:
      'Keep your phone number, market location, and stall timings accurate for buyers.',
    cropUpdatedToast: 'Updated {crop}',
    cropAddedToast: 'Added {crop} to marketplace',
    cropSaveFailed: 'Could not save crop listing',
    cropDeletedToast: 'Deleted {crop}',
    cropDeleteFailed: 'Failed to delete listing',
    deleteCropConfirmTitle: 'Delete crop listing?',
    deleteCropConfirmDesc: 'Remove "{crop}" from your listings? This cannot be undone.',
    deletingBtn: 'Deleting...',
    profileUpdatedToast: 'Profile settings updated',
    profileUpdateFailed: 'Failed to update profile',

    validationFullNameRequired: 'Please enter your full name.',
    validationCustomCropName: 'Please enter the crop name.',
    validationPriceRange: 'Enter a valid price between ₹0.01 and ₹10,00,000.',
    validationQuantityRange: 'Enter a valid quantity of 0 or more.',
    validationHarvestDate: 'Choose a harvest date within the last 365 days and not in the future.',
    validationDescriptionLength: 'Description must be 300 characters or fewer.',
    validationCurrentPasswordRequired: 'Please enter your current password.',
    validationInlinePrice: 'Price must be between 0.01 and 10,00,000.',
    validationInlineQty: 'Quantity must be 0 or more.',

    errorBoundaryTitle: 'Something went wrong',
    errorBoundaryDesc:
      'An unexpected display error occurred. Reload the page or return to the marketplace.',
    reloadPageBtn: 'Reload Page',
    notFoundTitle: 'Page not found',
    notFoundDesc: 'The page you are looking for does not exist or may have moved.',
    offlineBanner: 'You are offline — showing cached marketplace listings and price boards.',

    speakToAddCropBtn: 'Speak to Add Crop',
    voiceModalTitle: 'Speak to Add Crop',
    voiceSpeechLangAria: 'Speech recognition language',
    voiceListeningPrompt: 'Tap the mic and speak your crop, price, and quantity',
    voiceListeningActive: 'Listening... Speak clearly',
    voiceExamplePrompt: 'Example: "Tomato, 40 rupees, 50 kg"',
    voiceTapToSpeak: 'Tap mic to speak',
    voiceTapToStop: 'Tap to stop listening',
    voiceTranscriptLabel: 'Heard speech',
    voiceManualFallbackLabel: 'Or type what you want to say',
    voiceManualFallbackPlaceholder: 'e.g., Tomato 40 rupees 50 kg',
    voiceParsePhraseBtn: 'Fill Details',
    voiceOpenManualFormBtn: 'Use Full Form Instead',
    voiceUnsupportedMsg:
      'Voice recognition is not supported in this browser. Type your crop phrase below or use the full form.',
    voicePermissionDeniedMsg:
      'Microphone access was blocked. Allow microphone permission in Chrome and Windows Privacy settings, then reload, or type below.',
    voiceServiceBlockedMsg:
      'Browser speech recognition service is unavailable or blocked. Please use Chrome speech support or type below.',
    voiceNoSpeechMsg: 'No speech detected. Tap the mic and try speaking closer to the phone.',
    voiceNoMicMsg: 'No microphone was found on this device.',
    voiceNetworkErrorMsg: 'Voice service had a network error. Please try again or type below.',
    voiceUnknownErrorMsg: 'Could not start voice recognition. Please try again.',
    voiceConfirmHeading: 'Check your crop listing',
    voiceMissingFieldHint: 'Missing — please fill or adjust before posting',
    voiceSelectCropPrompt: 'Tap to choose crop',
    voiceDecreasePriceAria: 'Decrease price',
    voiceIncreasePriceAria: 'Increase price',
    voiceDecreaseQtyAria: 'Decrease quantity',
    voiceIncreaseQtyAria: 'Increase quantity',
    voiceReplayBtn: 'Replay',
    voiceMuteAudioAria: 'Mute voice readback',
    voiceUnmuteAudioAria: 'Unmute voice readback',
    voiceConfirmAndPostBtn: 'Confirm & Post',
    voicePostingBtn: 'Posting...',
    voiceTryAgainBtn: 'Try Again',
    voiceReadbackTemplate:
      '{crop}, {price} rupees per {unit}, {quantity} {unit}. Tap green to post or red to try again.',
    voiceReadbackIncomplete:
      'Some details are missing. Please check and fill the highlighted fields.',
    voiceOutlierSpokenWarning:
      'Warning: typical price is {price} rupees per {unit}. Are you sure you want to post {submittedPrice} rupees?',
  },
  kn: {
    brandSubtitle: 'ಸ್ಥಳೀಯ ರೈತ ಮಾರುಕಟ್ಟೆ ಮಾಹಿತಿ ವ್ಯವಸ್ಥೆ',
    navMarketplace: 'ಮಾರುಕಟ್ಟೆ',
    navPriceBoard: 'ದೈನಂದಿನ ದರ ಪಟ್ಟಿ',
    // TODO(native-review)
    navPriceTrends: 'ದರ ಪ್ರವೃತ್ತಿ',
    navLogin: 'ರೈತ ಲಾಗಿನ್',
    navRegister: 'ನೋಂದಣಿ',
    navDashboard: 'ರೈತ ಡ್ಯಾಶ್‌ಬೋರ್ಡ್',
    navLogout: 'ಲಾಗ್ ಔಟ್',
    navLoginShort: 'ಲಾಗಿನ್',
    backToMarketplace: 'ಮಾರುಕಟ್ಟೆಗೆ ಹಿಂತಿರುಗಿ',

    heroBadge: 'ಕೃಷಿಕನೆಕ್ಟ್ • ನೇರ ರೈತ-ಗ್ರಾಹಕ ಮಾರುಕಟ್ಟೆ',
    heroTitle: 'ರೈತರಿಂದ ನೇರವಾಗಿ ತಾಜಾ ಸ್ಥಳೀಯ ಬೆಳೆಗಳು',
    heroSubtitle:
      'ಬೆಳೆಗಳ ಲಭ್ಯತೆ ಮತ್ತು ನೇರ ದರಗಳನ್ನು ಪರಿಶೀಲಿಸಿ, ಮಧ್ಯವರ್ತಿಗಳಿಲ್ಲದೆ ಸ್ಥಳೀಯ ರೈತರನ್ನು ಸಂಪರ್ಕಿಸಿ.',
    searchPlaceholder: 'ಬೆಳೆ, ರೈತರ ಹೆಸರು ಅಥವಾ ಮಾರುಕಟ್ಟೆ ಸ್ಥಳದಿಂದ ಹುಡುಕಿ...',
    inStockOnly: 'ಲಭ್ಯವಿರುವವು ಮಾತ್ರ',
    allMarketLocations: 'ಎಲ್ಲಾ ಮಾರುಕಟ್ಟೆಗಳು',
    sortNewest: 'ಹೊಸದು',
    sortPriceAsc: 'ದರ: ಕಡಿಮೆಯಿಂದ ಹೆಚ್ಚು',
    sortPriceDesc: 'ದರ: ಹೆಚ್ಚಿನಿಂದ ಕಡಿಮೆ',
    listingSingular: 'ಪಟ್ಟಿ',
    listingPlural: 'ಪಟ್ಟಿಗಳು',
    loading: 'ಲೋಡ್ ಆಗುತ್ತಿದೆ...',
    noCropsTitle: 'ಯಾವುದೇ ಬೆಳೆಗಳು ಕಂಡುಬಂದಿಲ್ಲ',
    noCropsDesc: 'ನಿಮ್ಮ ಹುಡುಕಾಟವನ್ನು ಬದಲಾಯಿಸಿ ಅಥವಾ ಫಿಲ್ಟರ್‌ಗಳನ್ನು ಮರುಹೊಂದಿಸಿ.',
    resetFilters: 'ಫಿಲ್ಟರ್ ಮರುಹೊಂದಿಸಿ',
    tryAgain: 'ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ',

    catAll: 'ಎಲ್ಲಾ',
    catVegetables: 'ತರಕಾರಿಗಳು',
    catFruits: 'ಹಣ್ಣುಗಳು',
    catGrains: 'ಧಾನ್ಯಗಳು ಮತ್ತು ಬೇಳೆಕಾಳುಗಳು',
    catCoffee: 'ಕಾಫಿ ಮತ್ತು ತೋಟಗಾರಿಕೆ',
    catLeafy: 'ಸೊಪ್ಪುಗಳು',
    catSpices: 'ಮಸಾಲೆ ಮತ್ತು ಗಿಡಮೂಲಿಕೆಗಳು',

    statusAvailable: 'ಲಭ್ಯವಿದೆ',
    statusLimited: 'ಸೀಮಿತ ದಾಸ್ತಾನು',
    statusSoldOut: 'ಮಾರಾಟವಾಗಿದೆ',

    availableLabel: 'ಲಭ್ಯ ಪ್ರಮಾಣ:',
    harvestedLabel: 'ಕೊಯ್ಲು:',
    contactFarmer: 'ರೈತರನ್ನು ಸಂಪರ್ಕಿಸಿ',

    currentPrice: 'ಪ್ರಸ್ತುತ ದರ',
    availableQty: 'ಲಭ್ಯ ಪ್ರಮಾಣ',
    harvestDate: 'ಕೊಯ್ಲು ದಿನಾಂಕ',
    localGrower: 'ಸ್ಥಳೀಯ ರೈತ',
    stallTimings: 'ಅಂಗಡಿ ಸಮಯ',
    getDirections: 'ದಾರಿ ತೋರಿಸಿ',
    callFarmer: 'ರೈತರಿಗೆ ಕರೆ ಮಾಡಿ',
    whatsapp: 'ವಾಟ್ಸಾಪ್',
    copyPhoneNumber: 'ಫೋನ್ ನಂಬರ್ ಕಾಪಿ ಮಾಡಿ',
    copied: 'ಕಾಪಿ ಆಗಿದೆ!',

    priceBoardTitle: 'ದೈನಂದಿನ ಮಾರುಕಟ್ಟೆ ದರ ಪಟ್ಟಿ',
    priceBoardSubtitle: 'ಸ್ಥಳೀಯ ರೈತರು ಮತ್ತು ಮಾರುಕಟ್ಟೆಗಳ ನೇರ ಬೆಳೆ ದರಗಳನ್ನು ಹೋಲಿಸಿ.',
    filterPlaceholder: 'ಬೆಳೆ, ರೈತ ಅಥವಾ ಮಾರುಕಟ್ಟೆ ಹುಡುಕಿ...',
    allCategories: 'ಎಲ್ಲಾ ವರ್ಗಗಳು',
    colCrop: 'ಬೆಳೆ',
    colCategory: 'ವರ್ಗ',
    colPrice: 'ದರ',
    colQty: 'ಲಭ್ಯ ಪ್ರಮಾಣ',
    colMarket: 'ಮಾರುಕಟ್ಟೆ',
    colFarmer: 'ರೈತ',
    colStatus: 'ಸ್ಥಿತಿ',
    colAction: 'ಕ್ರಿಯೆ',
    contactShort: 'ಸಂಪರ್ಕಿಸಿ',
    ratesRangeLabel: 'ಕನಿಷ್ಠ – ಗರಿಷ್ಠ',
    ratesListingsLabel: 'ಪಟ್ಟಿಗಳು',
    ratesMarketsLabel: 'ಮಾರುಕಟ್ಟೆಗಳು',
    ratesTotalQtyLabel: 'ಒಟ್ಟು ಪ್ರಮಾಣ',
    ratesLastUpdatedLabel: 'ಕೊನೆಯ ನವೀಕರಣ',
    ratesViewListingBtn: '{count} ಪಟ್ಟಿ ನೋಡಿ',
    ratesViewListingsBtn: '{count} ಪಟ್ಟಿಗಳನ್ನು ನೋಡಿ',
    ratesHideListingsBtn: 'ಪಟ್ಟಿಗಳನ್ನು ಮರೆಮಾಡಿ',

    // TODO(native-review)
    trendsTitle: 'ಮಾರುಕಟ್ಟೆ ದರ ಪ್ರವೃತ್ತಿ',
    trendsSubtitle:
      'ಸ್ಥಳೀಯ ಮಾರುಕಟ್ಟೆಗಳಲ್ಲಿ ರೈತರು ವರದಿ ಮಾಡಿದ ದೈನಂದಿನ ಮಧ್ಯಮ ದರ ಮತ್ತು ಕನಿಷ್ಠ–ಗರಿಷ್ಠ ವ್ಯಾಪ್ತಿ.',
    selectCrop: 'ಬೆಳೆ ಆಯ್ಕೆಮಾಡಿ',
    marketLocation: 'ಮಾರುಕಟ್ಟೆ ಸ್ಥಳ',
    allMarkets: 'ಎಲ್ಲಾ ಮಾರುಕಟ್ಟೆಗಳು',
    timeWindowLabel: 'ಅವಧಿ',
    days7Label: '7 ದಿನ',
    days14Label: '14 ದಿನ',
    days30Label: '30 ದಿನ',
    trendsReliabilityNote:
      'ರೈತರು ವರದಿ ಮಾಡಿದ ದರಗಳನ್ನು ಆಧರಿಸಿದೆ; ಕಡಿಮೆ ವರದಿಗಳಿದ್ದರೆ ಪ್ರವೃತ್ತಿ ಕಡಿಮೆ ವಿಶ್ವಾಸಾರ್ಹವಾಗಿರುತ್ತದೆ.',
    latestMedianLabel: 'ಇತ್ತೀಚಿನ ಮಧ್ಯಮ ದರ',
    periodChangeLabel: 'ಅವಧಿಯ ಬದಲಾವಣೆ',
    totalReportsLabel: 'ವರದಿಗಳ ಸಂಖ್ಯೆ',
    lastReportDateLabel: 'ಕೊನೆಯ ವರದಿ ದಿನಾಂಕ',
    medianPriceLabel: 'ದೈನಂದಿನ ಮಧ್ಯಮ ದರ',
    minMaxRangeLabel: 'ಕನಿಷ್ಠ–ಗರಿಷ್ಠ ವ್ಯಾಪ್ತಿ',
    reportSingular: 'ವರದಿ',
    reportPlural: 'ವರದಿಗಳು',
    trendChartTitle: 'ವರದಿಯಾದ ದರ ಪ್ರವೃತ್ತಿ',
    trendChartSubtitle:
      'ಹಸಿರು ರೇಖೆ ದೈನಂದಿನ ಮಧ್ಯಮ ದರವನ್ನು ತೋರಿಸುತ್ತದೆ; ಮಬ್ಬು ಪಟ್ಟಿ ಕನಿಷ್ಠ–ಗರಿಷ್ಠ ವ್ಯಾಪ್ತಿಯನ್ನು ತೋರಿಸುತ್ತದೆ.',
    insufficientDataTitle: 'ಪ್ರವೃತ್ತಿ ತೋರಿಸಲು ಸಾಕಷ್ಟು ಮಾಹಿತಿ ಇಲ್ಲ',
    insufficientDataDesc:
      'ಈ ಆಯ್ಕೆಗೆ ಕನಿಷ್ಠ 3 ವಿಭಿನ್ನ ದಿನಗಳಲ್ಲಿ ಕನಿಷ್ಠ 3 ದರ ವರದಿಗಳು ಬೇಕಾಗುತ್ತವೆ. ಹೆಚ್ಚಿನ ದಿನಗಳ ಅವಧಿ ಅಥವಾ ಎಲ್ಲಾ ಮಾರುಕಟ್ಟೆಗಳನ್ನು ಆಯ್ಕೆಮಾಡಿ.',
    noReportsTitle: 'ಯಾವುದೇ ದರ ವರದಿಗಳು ಲಭ್ಯವಿಲ್ಲ',
    noReportsDesc: 'ಈ ಆಯ್ಕೆಗೆ ಇನ್ನೂ ಯಾವುದೇ ರೈತರ ದರ ವರದಿಗಳು ದಾಖಲಾಗಿಲ್ಲ.',
    trendsLoadError: 'ದರ ಪ್ರವೃತ್ತಿ ಮಾಹಿತಿಯನ್ನು ಲೋಡ್ ಮಾಡಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ.',
    dayWindowSummary: 'ಕಳೆದ {days} ದಿನಗಳಲ್ಲಿ',
    fromFirstToLatest: 'ಮೊದಲ ದಿನದಿಂದ ಕೊನೆಯ ದಿನಕ್ಕೆ',
    footerTagline: 'ರೈತರಿಂದ ನೇರ ದರ, ಲಭ್ಯತೆ ಮತ್ತು ವರದಿಯಾದ ದರ ಪ್ರವೃತ್ತಿಗಳು',

    welcomePrefix: 'ಸ್ವಾಗತ,',
    // TODO(native-review)
    seePriceTrendsBtn: 'ದರ ಪ್ರವೃತ್ತಿ ನೋಡಿ',
    addNewCropBtn: 'ಹೊಸ ಬೆಳೆ ಸೇರಿಸಿ',
    myCropListings: 'ನನ್ನ ಬೆಳೆ ಪಟ್ಟಿಗಳು',
    profileSettings: 'ಪ್ರೊಫೈಲ್ ಸೆಟ್ಟಿಂಗ್ಸ್',
    editBtn: 'ತಿದ್ದುಪಡಿ',
    deleteBtn: 'ಅಳಿಸಿ',
    saveChangesBtn: 'ಬದಲಾವಣೆ ಉಳಿಸಿ',
    cancelBtn: 'ರದ್ದುಮಾಡಿ',
    addCropBtn: 'ಬೆಳೆ ಸೇರಿಸಿ',
    farmerLoginTitle: 'ರೈತ ಲಾಗಿನ್',
    farmerLoginSubtitle: 'ನಿಮ್ಮ ಕೃಷಿಕನೆಕ್ಟ್ ಪಟ್ಟಿಗಳನ್ನು ನಿರ್ವಹಿಸಲು ಲಾಗಿನ್ ಆಗಿ',
    registerTitle: 'ಸ್ಥಳೀಯ ರೈತರಾಗಿ ನೋಂದಾಯಿಸಿ',
    registerSubtitle: 'ನಿಮ್ಮ ಬೆಳೆಗಳನ್ನು ಸೇರಿಸಿ, ದರಗಳನ್ನು ನವೀಕರಿಸಿ ಮತ್ತು ನೇರವಾಗಿ ಗ್ರಾಹಕರನ್ನು ಸಂಪರ್ಕಿಸಿ.',
    signInBtn: 'ಲಾಗಿನ್ ಆಗಿ',
    createAccountBtn: 'ರೈತ ಖಾತೆ ರಚಿಸಿ',

    // TODO(native-review)
    loadingContactDetails: 'ಸಂಪರ್ಕ ವಿವರಗಳನ್ನು ಲೋಡ್ ಮಾಡಲಾಗುತ್ತಿದೆ...',
    contactLoadError: 'ರೈತರ ಸಂಪರ್ಕ ವಿವರಗಳನ್ನು ಲೋಡ್ ಮಾಡಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ.',
    copyPhoneFailed: 'ಫೋನ್ ನಂಬರ್ ಕಾಪಿ ಮಾಡಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ',
    passwordMinLengthError: 'ಪಾಸ್‌ವರ್ಡ್ ಕನಿಷ್ಠ 8 ಅಕ್ಷರಗಳನ್ನು ಹೊಂದಿರಬೇಕು.',
    passwordPlaceholder8: 'ಕನಿಷ್ಠ 8 ಅಕ್ಷರಗಳು',
    changePasswordTitle: 'ಪಾಸ್‌ವರ್ಡ್ ಬದಲಾಯಿಸಿ',
    changePasswordSubtitle: 'ನಿಮ್ಮ ಖಾತೆಯ ಪಾಸ್‌ವರ್ಡ್ ಅನ್ನು ನವೀಕರಿಸಿ. ಕನಿಷ್ಠ 8 ಅಕ್ಷರಗಳನ್ನು ಬಳಸಿ.',
    currentPasswordLabel: 'ಪ್ರಸ್ತುತ ಪಾಸ್‌ವರ್ಡ್',
    newPasswordLabel: 'ಹೊಸ ಪಾಸ್‌ವರ್ಡ್',
    confirmNewPasswordLabel: 'ಹೊಸ ಪಾಸ್‌ವರ್ಡ್ ದೃಢೀಕರಿಸಿ',
    currentPasswordPlaceholder: 'ಪ್ರಸ್ತುತ ಪಾಸ್‌ವರ್ಡ್ ನಮೂದಿಸಿ',
    newPasswordPlaceholder: 'ಕನಿಷ್ಠ 8 ಅಕ್ಷರಗಳು',
    confirmNewPasswordPlaceholder: 'ಹೊಸ ಪಾಸ್‌ವರ್ಡ್ ಮತ್ತೆ ನಮೂದಿಸಿ',
    updatePasswordBtn: 'ಪಾಸ್‌ವರ್ಡ್ ನವೀಕರಿಸಿ',
    updatingPasswordBtn: 'ನವೀಕರಿಸಲಾಗುತ್ತಿದೆ...',
    passwordMismatchError: 'ಹೊಸ ಪಾಸ್‌ವರ್ಡ್‌ಗಳು ಹೊಂದಿಕೆಯಾಗುತ್ತಿಲ್ಲ.',
    passwordUpdatedSuccess: 'ಪಾಸ್‌ವರ್ಡ್ ಯಶಸ್ವಿಯಾಗಿ ನವೀಕರಿಸಲಾಗಿದೆ.',
    passwordUpdateFailed: 'ಪಾಸ್‌ವರ್ಡ್ ನವೀಕರಿಸಲು ವಿಫಲವಾಗಿದೆ.',
    // TODO(native-review)
    notUpdatedForDays: '{days} ದಿನಗಳಿಂದ ನವೀಕರಿಸಿಲ್ಲ',
    updateBtn: 'ನವೀಕರಿಸಿ',
    markSoldOutBtn: 'ಮಾರಾಟವಾಗಿದೆ',
    backInStockBtn: 'ಮತ್ತೆ ಲಭ್ಯವಿದೆ',
    priceOutlierPrompt: 'ಸಾಮಾನ್ಯ ದರ ಪ್ರತಿ {unit} ಗೆ {price} ಆಗಿದೆ. ನೀವು ಖಚಿತವಾಗಿ ಇದೇ ದರವನ್ನು ಉಳಿಸಲು ಬಯಸುವಿರಾ?',
    confirmPriceBtn: 'ಹೌದು, ದರ ಉಳಿಸಿ',
    priceLabel: 'ದರ',
    qtyLabel: 'ಪ್ರಮಾಣ',
    quickUpdateSuccess: 'ಪಟ್ಟಿ ನವೀಕರಿಸಲಾಗಿದೆ',
    quickUpdateFailed: 'ಪಟ್ಟಿ ನವೀಕರಿಸಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ',
    priceBoardLoadError: 'ದೈನಂದಿನ ದರ ಪಟ್ಟಿಯನ್ನು ಲೋಡ್ ಮಾಡಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ.',
    myCropsLoadError: 'ನಿಮ್ಮ ಬೆಳೆ ಪಟ್ಟಿಗಳನ್ನು ಲೋಡ್ ಮಾಡಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ.',
    loadErrorTitle: 'ಮಾಹಿತಿ ಲೋಡ್ ಮಾಡಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ',
    marketplaceLoadErrorTitle: 'ಮಾರುಕಟ್ಟೆಯನ್ನು ಲೋಡ್ ಮಾಡಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ',

    // TODO(native-review)
    cropLabelField: 'ಬೆಳೆ',
    selectCropPlaceholder: 'ಬೆಳೆ ಆಯ್ಕೆಮಾಡಿ...',
    searchCropInputPlaceholder: 'ಇಂಗ್ಲಿಷ್ ಅಥವಾ ಕನ್ನಡದಲ್ಲಿ ಬೆಳೆ ಹುಡುಕಿ...',
    otherCropOption: 'ಇತರ ಬೆಳೆ (ಸ್ವತಃ ನಮೂದಿಸಿ)',
    customCropNameLabel: 'ಬೆಳೆಯ ಹೆಸರು',
    customCropNamePlaceholder: 'ಉದಾ. ಹಲಸಿನ ಹಣ್ಣು',
    noMatchingCatalogCrops: 'ಹೊಂದುವ ಬೆಳೆಗಳು ಕಂಡುಬಂದಿಲ್ಲ',
    selectMarketPlaceholder: 'ಮಾರುಕಟ್ಟೆ ಸ್ಥಳ ಆಯ್ಕೆಮಾಡಿ...',
    otherMarketOption: 'ಇತರ ಮಾರುಕಟ್ಟೆ (ಸ್ವತಃ ನಮೂದಿಸಿ)',
    otherMarketPlaceholder: 'ಗ್ರಾಮ ಅಥವಾ ಮಾರುಕಟ್ಟೆಯ ಹೆಸರು ನಮೂದಿಸಿ',
    catalogAutoFilledHint: 'ವರ್ಗ ಮತ್ತು ಘಟಕ ಸ್ವಯಂ ತುಂಬಲಾಗಿದೆ',
    categoryLabel: 'ವರ್ಗ',
    priceRupeeLabel: 'ದರ (₹)',
    quantityLabel: 'ಪ್ರಮಾಣ',
    unitLabel: 'ಘಟಕ',
    availabilityStatusLabel: 'ಲಭ್ಯತೆ ಸ್ಥಿತಿ',
    harvestDateLabel: 'ಕೊಯ್ಲು ದಿನಾಂಕ',
    marketLocationLabel: 'ಮಾರುಕಟ್ಟೆ ಸ್ಥಳ',
    descriptionOptionalLabel: 'ವಿವರಣೆ (ಐಚ್ಛಿಕ)',
    descriptionPlaceholder: 'ಗುಣಮಟ್ಟ, ತಳಿ ಅಥವಾ ಕೊಯ್ಲು ವಿವರ...',
    savingBtn: 'ಉಳಿಸಲಾಗುತ್ತಿದೆ...',
    validationSelectCrop: 'ದಯವಿಟ್ಟು ಬೆಳೆಯನ್ನು ಆಯ್ಕೆಮಾಡಿ ಅಥವಾ ಹೆಸರು ನಮೂದಿಸಿ.',
    validationSelectMarket: 'ದಯವಿಟ್ಟು ಮಾರುಕಟ್ಟೆ ಸ್ಥಳವನ್ನು ಆಯ್ಕೆಮಾಡಿ ಅಥವಾ ನಮೂದಿಸಿ.',

    // TODO(native-review)
    shareBtn: 'ಹಂಚಿಕೊಳ್ಳಿ',
    shareListingBtn: 'ಪಟ್ಟಿ ಹಂಚಿಕೊಳ್ಳಿ',
    shareListingSummary: 'ತಾಜಾ {crop} {price}/{unit} ದರದಲ್ಲಿ - {market}',
    shareListingText: 'ತಾಜಾ {crop} {price}/{unit} ದರದಲ್ಲಿ - {market}: {url}',
    listingNotFoundTitle: 'ಪಟ್ಟಿ ಕಂಡುಬಂದಿಲ್ಲ',
    listingNotFoundDesc: 'ಈ ಬೆಳೆ ಪಟ್ಟಿಯನ್ನು ತೆಗೆದುಹಾಕಿರಬಹುದು ಅಥವಾ ಲಿಂಕ್ ತಪ್ಪಾಗಿರಬಹುದು.',
    listingLoadErrorTitle: 'ಪಟ್ಟಿಯನ್ನು ಲೋಡ್ ಮಾಡಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ',
    listingLoadErrorDesc: 'ಈ ಬೆಳೆ ಪಟ್ಟಿಯನ್ನು ಲೋಡ್ ಮಾಡಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ. ದಯವಿಟ್ಟು ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.',
    listingDescriptionLabel: 'ವಿವರಣೆ',
    staleBannerTitle: 'ನಿಮ್ಮ ಕೆಲವು ಪಟ್ಟಿಗಳಿಗೆ ದೃಢೀಕರಣ ಬೇಕಾಗಿದೆ',
    staleBannerDesc:
      '{count} ಪಟ್ಟಿ(ಗಳು) 3 ದಿನಗಳಿಂದ ನವೀಕರಿಸಲಾಗಿಲ್ಲ. ಅವು ಇನ್ನೂ ಅದೇ ದರದಲ್ಲಿ ಲಭ್ಯವಿವೆ ಎಂದು ದೃಢೀಕರಿಸಿ.',
    staleBannerHiddenNote:
      '{hidden} ಪಟ್ಟಿ(ಗಳು) ಖರೀದಿದಾರರಿಂದ ಮರೆಮಾಡಲಾಗಿದೆ ({days}+ ದಿನಗಳಿಂದ ನವೀಕರಿಸಿಲ್ಲ).',
    hiddenFromBuyersBadge: 'ಖರೀದಿದಾರರಿಂದ ಮರೆಮಾಡಲಾಗಿದೆ',
    confirmStillAvailableBtn: 'ಇನ್ನೂ ಲಭ್ಯವಿದೆ ಎಂದು ದೃಢೀಕರಿಸಿ',
    confirmingBtn: 'ದೃಢೀಕರಿಸಲಾಗುತ್ತಿದೆ...',
    confirmAllBtn: 'ಎಲ್ಲವನ್ನೂ ದೃಢೀಕರಿಸಿ',
    confirmSuccess: 'ಪಟ್ಟಿ ಇನ್ನೂ ಲಭ್ಯವಿದೆ ಎಂದು ದೃಢೀಕರಿಸಲಾಗಿದೆ',
    confirmAllSuccess: '{count} ಪಟ್ಟಿ(ಗಳು) ಇನ್ನೂ ಲಭ್ಯವಿವೆ ಎಂದು ದೃಢೀಕರಿಸಲಾಗಿದೆ',
    confirmFailed: 'ಪಟ್ಟಿಯನ್ನು ದೃಢೀಕರಿಸಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ',

    // TODO(native-review)
    unitKg: 'ಕೆ.ಜಿ',
    unitQuintal: 'ಕ್ವಿಂಟಾಲ್',
    unitDozen: 'ಡಜನ್',
    unitBunch: 'ಕಟ್ಟು',
    unitLitre: 'ಲೀಟರ್',

    // TODO(native-review)
    brandName: 'ಕೃಷಿಕನೆಕ್ಟ್',
    logoAlt: 'ಕೃಷಿಕನೆಕ್ಟ್ ಲೋಗೋ',
    primaryNavAria: 'ಮುಖ್ಯ ನ್ಯಾವಿಗೇಷನ್',
    toggleMenuAria: 'ನ್ಯಾವಿಗೇಷನ್ ಮೆನು ತೆರೆಯಿರಿ ಅಥವಾ ಮುಚ್ಚಿ',
    languageSelectorAria: 'ಭಾಷೆ ಆಯ್ಕೆ',
    closeNotificationAria: 'ಸೂಚನೆಯನ್ನು ಮುಚ್ಚಿ',
    closeModalAria: 'ಮೋಡಲ್ ಮುಚ್ಚಿ',
    selectPlaceholder: 'ಆಯ್ಕೆಮಾಡಿ...',
    filterByMarketAria: 'ಮಾರುಕಟ್ಟೆ ಸ್ಥಳದ ಪ್ರಕಾರ ಫಿಲ್ಟರ್ ಮಾಡಿ',
    sortCropsAria: 'ಬೆಳೆಗಳನ್ನು ವಿಂಗಡಿಸಿ',
    filterByCategoryAria: 'ವರ್ಗದ ಪ್ರಕಾರ ಫಿಲ್ಟರ್ ಮಾಡಿ',

    // TODO(native-review)
    marketplaceLoadErrorDesc: 'ಬೆಳೆ ಪಟ್ಟಿಗಳನ್ನು ಲೋಡ್ ಮಾಡಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ.',
    whatsappMessage:
      'ನಮಸ್ಕಾರ {farmer}, ಕೃಷಿಕನೆಕ್ಟ್‌ನಲ್ಲಿ {market} ಮಾರುಕಟ್ಟೆಯಲ್ಲಿರುವ ನಿಮ್ಮ {crop} ಪಟ್ಟಿಯನ್ನು ({price}/{unit}) ನೋಡಿದ್ದೇನೆ.',
    copiedPhoneToast: 'ಕಾಪಿ ಆಗಿದೆ! {phone}',

    // TODO(native-review)
    fullNameLabel: 'ಪೂರ್ಣ ಹೆಸರು',
    fullNamePlaceholder: 'ಉದಾ. ರಮೇಶ್ ಗೌಡ',
    phoneNumberLabel: 'ಫೋನ್ ನಂಬರ್',
    phonePlaceholder: 'ಉದಾ. 9845012345',
    passwordLabel: 'ಪಾಸ್‌ವರ್ಡ್',
    passwordPlaceholder: 'ನಿಮ್ಮ ಪಾಸ್‌ವರ್ಡ್ ನಮೂದಿಸಿ',
    signingInBtn: 'ಲಾಗಿನ್ ಆಗುತ್ತಿದೆ...',
    loginSuccessToast: 'ನಿಮ್ಮ ಕೃಷಿಕನೆಕ್ಟ್ ಡ್ಯಾಶ್‌ಬೋರ್ಡ್‌ಗೆ ಮತ್ತೆ ಸ್ವಾಗತ!',
    loginFailedError: 'ತಪ್ಪಾದ ಫೋನ್ ನಂಬರ್ ಅಥವಾ ಪಾಸ್‌ವರ್ಡ್.',
    invalidPhoneError: 'ದಯವಿಟ್ಟು ಮಾನ್ಯವಾದ 10-ಅಂಕಿಯ ಫೋನ್ ನಂಬರ್ ನಮೂದಿಸಿ.',
    invalidPhoneDetailedError: 'ಮಾನ್ಯವಾದ 10-ಅಂಕಿಯ ಮೊಬೈಲ್ ನಂಬರ್ ನಮೂದಿಸಿ (ಉದಾ. 9845012345).',
    passwordRequiredError: 'ದಯವಿಟ್ಟು ನಿಮ್ಮ ಪಾಸ್‌ವರ್ಡ್ ನಮೂದಿಸಿ.',
    demoAccountPrefix: 'ಡೆಮೊ ರೈತ ಖಾತೆ:',
    newHerePrompt: 'ಹೊಸಬರೇ?',
    createAccountLink: 'ರೈತ ಖಾತೆ ರಚಿಸಿ',
    creatingAccountBtn: 'ಖಾತೆ ರಚಿಸಲಾಗುತ್ತಿದೆ...',
    registerSuccessToast: 'ರೈತ ಖಾತೆ ರಚಿಸಲಾಗಿದೆ! ಕೃಷಿಕನೆಕ್ಟ್‌ಗೆ ಸ್ವಾಗತ.',
    registerFailedError: 'ನೋಂದಣಿ ವಿಫಲವಾಗಿದೆ.',
    alreadyRegisteredPrompt: 'ಈಗಾಗಲೇ ನೋಂದಾಯಿಸಿದ್ದೀರಾ?',
    signInHereLink: 'ಇಲ್ಲಿ ಲಾಗಿನ್ ಆಗಿ',

    // TODO(native-review)
    stallFromLabel: 'ಪ್ರಾರಂಭ',
    stallToLabel: 'ಮುಕ್ತಾಯ',
    validationStallTimingsRequired: 'ದಯವಿಟ್ಟು ಅಂಗಡಿ ತೆರೆಯುವ ಮತ್ತು ಮುಚ್ಚುವ ಸಮಯ ಎರಡನ್ನೂ ನಮೂದಿಸಿ.',
    validationStallTimingsOrder: 'ಮುಚ್ಚುವ ಸಮಯವು ತೆರೆಯುವ ಸಮಯದ ನಂತರವಿರಬೇಕು.',

    // TODO(native-review)
    noFarmerCropsTitle: 'ಇನ್ನೂ ಯಾವುದೇ ಬೆಳೆ ಪಟ್ಟಿಗಳಿಲ್ಲ',
    noFarmerCropsDesc:
      'ಸ್ಥಳೀಯ ಖರೀದಿದಾರರು ನಿಮ್ಮ ದರಗಳನ್ನು ನೋಡಲು ಮತ್ತು ನಿಮ್ಮನ್ನು ಸಂಪರ್ಕಿಸಲು ನಿಮ್ಮ ಮೊದಲ ಬೆಳೆ ಪಟ್ಟಿಯನ್ನು ಸೇರಿಸಿ.',
    profileSettingsSubtitle:
      'ಖರೀದಿದಾರರಿಗಾಗಿ ನಿಮ್ಮ ಫೋನ್ ನಂಬರ್, ಮಾರುಕಟ್ಟೆ ಸ್ಥಳ ಮತ್ತು ಅಂಗಡಿ ಸಮಯವನ್ನು ನಿಖರವಾಗಿರಿಸಿ.',
    cropUpdatedToast: '{crop} ನವೀಕರಿಸಲಾಗಿದೆ',
    cropAddedToast: '{crop} ಅನ್ನು ಮಾರುಕಟ್ಟೆಗೆ ಸೇರಿಸಲಾಗಿದೆ',
    cropSaveFailed: 'ಬೆಳೆ ಪಟ್ಟಿಯನ್ನು ಉಳಿಸಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ',
    cropDeletedToast: '{crop} ಅಳಿಸಲಾಗಿದೆ',
    cropDeleteFailed: 'ಪಟ್ಟಿಯನ್ನು ಅಳಿಸಲು ವಿಫಲವಾಗಿದೆ',
    deleteCropConfirmTitle: 'ಬೆಳೆ ಪಟ್ಟಿಯನ್ನು ಅಳಿಸುವುದೇ?',
    deleteCropConfirmDesc: 'ನಿಮ್ಮ ಪಟ್ಟಿಗಳಿಂದ "{crop}" ಅನ್ನು ತೆಗೆದುಹಾಕುವುದೇ? ಇದನ್ನು ಹಿಂಪಡೆಯಲು ಸಾಧ್ಯವಿಲ್ಲ.',
    deletingBtn: 'ಅಳಿಸಲಾಗುತ್ತಿದೆ...',
    profileUpdatedToast: 'ಪ್ರೊಫೈಲ್ ಸೆಟ್ಟಿಂಗ್ಸ್ ನವೀಕರಿಸಲಾಗಿದೆ',
    profileUpdateFailed: 'ಪ್ರೊಫೈಲ್ ನವೀಕರಿಸಲು ವಿಫಲವಾಗಿದೆ',

    // TODO(native-review)
    validationFullNameRequired: 'ದಯವಿಟ್ಟು ನಿಮ್ಮ ಪೂರ್ಣ ಹೆಸರನ್ನು ನಮೂದಿಸಿ.',
    validationCustomCropName: 'ದಯವಿಟ್ಟು ಬೆಳೆಯ ಹೆಸರನ್ನು ನಮೂದಿಸಿ.',
    validationPriceRange: '₹0.01 ಮತ್ತು ₹10,00,000 ನಡುವಿನ ಮಾನ್ಯ ದರವನ್ನು ನಮೂದಿಸಿ.',
    validationQuantityRange: '0 ಅಥವಾ ಅದಕ್ಕಿಂತ ಹೆಚ್ಚಿನ ಮಾನ್ಯ ಪ್ರಮಾಣವನ್ನು ನಮೂದಿಸಿ.',
    validationHarvestDate: 'ಕಳೆದ 365 ದಿನಗಳ ಒಳಗಿನ ಮತ್ತು ಭವಿಷ್ಯದ್ದಲ್ಲದ ಕೊಯ್ಲು ದಿನಾಂಕವನ್ನು ಆಯ್ಕೆಮಾಡಿ.',
    validationDescriptionLength: 'ವಿವರಣೆ 300 ಅಕ್ಷರಗಳು ಅಥವಾ ಅದಕ್ಕಿಂತ ಕಡಿಮೆ ಇರಬೇಕು.',
    validationCurrentPasswordRequired: 'ದಯವಿಟ್ಟು ನಿಮ್ಮ ಪ್ರಸ್ತುತ ಪಾಸ್‌ವರ್ಡ್ ನಮೂದಿಸಿ.',
    validationInlinePrice: 'ದರ 0.01 ಮತ್ತು 10,00,000 ನಡುವೆ ಇರಬೇಕು.',
    validationInlineQty: 'ಪ್ರಮಾಣ 0 ಅಥವಾ ಅದಕ್ಕಿಂತ ಹೆಚ್ಚಿರಬೇಕು.',

    // TODO(native-review)
    errorBoundaryTitle: 'ಏನೋ ತಪ್ಪಾಗಿದೆ',
    errorBoundaryDesc:
      'ಅನಿರೀಕ್ಷಿತ ದೋಷ ಉಂಟಾಗಿದೆ. ದಯವಿಟ್ಟು ಪುಟವನ್ನು ಮರುಲೋಡ್ ಮಾಡಿ ಅಥವಾ ಮಾರುಕಟ್ಟೆಗೆ ಹಿಂತಿರುಗಿ.',
    reloadPageBtn: 'ಪುಟವನ್ನು ಮರುಲೋಡ್ ಮಾಡಿ',
    notFoundTitle: 'ಪುಟ ಕಂಡುಬಂದಿಲ್ಲ',
    notFoundDesc: 'ನೀವು ಹುಡುಕುತ್ತಿರುವ ಪುಟ ಅಸ್ತಿತ್ವದಲ್ಲಿಲ್ಲ ಅಥವಾ ಸ್ಥಳಾಂತರಗೊಂಡಿರಬಹುದು.',
    offlineBanner: 'ನೀವು ಆಫ್‌ಲೈನ್‌ನಲ್ಲಿದ್ದೀರಿ — ಸಂಗ್ರಹಿಸಿದ ಮಾರುಕಟ್ಟೆ ಪಟ್ಟಿಗಳು ಮತ್ತು ದರಗಳನ್ನು ತೋರಿಸಲಾಗುತ್ತಿದೆ.',

    // TODO(native-review)
    speakToAddCropBtn: 'ಮಾತನಾಡಿ ಬೆಳೆ ಸೇರಿಸಿ',
    voiceModalTitle: 'ಮಾತಿನ ಮೂಲಕ ಬೆಳೆ ಸೇರಿಸಿ',
    voiceSpeechLangAria: 'ಧ್ವನಿ ಗುರುತಿಸುವಿಕೆ ಭಾಷೆ',
    voiceListeningPrompt: 'ಮೈಕ್ ಒತ್ತಿ ಬೆಳೆ, ದರ ಮತ್ತು ಪ್ರಮಾಣವನ್ನು ಹೇಳಿ',
    voiceListeningActive: 'ಕೇಳಿಸಿಕೊಳ್ಳಲಾಗುತ್ತಿದೆ... ಸ್ಪಷ್ಟವಾಗಿ ಮಾತನಾಡಿ',
    voiceExamplePrompt: 'ಉದಾಹರಣೆ: "ಟೊಮೇಟೊ, 40 ರೂಪಾಯಿ, 50 ಕೆಜಿ"',
    voiceTapToSpeak: 'ಮಾತನಾಡಲು ಮೈಕ್ ಒತ್ತಿ',
    voiceTapToStop: 'ನಿಲ್ಲಿಸಲು ಒತ್ತಿ',
    voiceTranscriptLabel: 'ಕೇಳಿದ ಮಾತು',
    voiceManualFallbackLabel: 'ಅಥವಾ ನೀವು ಹೇಳಲು ಬಯಸಿದ್ದನ್ನು ಟೈಪ್ ಮಾಡಿ',
    voiceManualFallbackPlaceholder: 'ಉದಾ., ಟೊಮೇಟೊ 40 ರೂಪಾಯಿ 50 ಕೆಜಿ',
    voiceParsePhraseBtn: 'ವಿವರಗಳನ್ನು ತುಂಬಿಸಿ',
    voiceOpenManualFormBtn: 'ಪೂರ್ಣ ಫಾರ್ಮ್ ಬಳಸಿ',
    voiceUnsupportedMsg:
      'ಈ ಬ್ರೌಸರ್‌ನಲ್ಲಿ ಧ್ವನಿ ಗುರುತಿಸುವಿಕೆ ಬೆಂಬಲಿತವಾಗಿಲ್ಲ. ಕೆಳಗೆ ಟೈಪ್ ಮಾಡಿ ಅಥವಾ ಪೂರ್ಣ ಫಾರ್ಮ್ ಬಳಸಿ.',
    voicePermissionDeniedMsg:
      'ಮೈಕ್ರೋಫೋನ್ ಅನುಮತಿಯನ್ನು ನಿರ್ಬಂಧಿಸಲಾಗಿದೆ. ಕ್ರೋಮ್ ಮತ್ತು ವಿಂಡೋಸ್ ಸೆಟ್ಟಿಂಗ್‌ಗಳಲ್ಲಿ ಅನುಮತಿ ನೀಡಿ ಪುಟವನ್ನು ಮರುಲೋಡ್ ಮಾಡಿ, ಅಥವಾ ಕೆಳಗೆ ಟೈಪ್ ಮಾಡಿ.',
    voiceServiceBlockedMsg:
      'ಬ್ರೌಸರ್ ಧ್ವನಿ ಗುರುತಿಸುವಿಕೆ ಸೇವೆ ಲಭ್ಯವಿಲ್ಲ ಅಥವಾ ನಿರ್ಬಂಧಿಸಲಾಗಿದೆ. ದಯವಿಟ್ಟು ಕೆಳಗೆ ಟೈಪ್ ಮಾಡಿ.',
    voiceNoSpeechMsg: 'ಧ್ವನಿ ಕೇಳಿಸಲಿಲ್ಲ. ಮೈಕ್ ಒತ್ತಿ ಫೋನ್ ಹತ್ತಿರ ಸ್ಪಷ್ಟವಾಗಿ ಮಾತನಾಡಿ.',
    voiceNoMicMsg: 'ಈ ಸಾಧನದಲ್ಲಿ ಮೈಕ್ರೋಫೋನ್ ಕಂಡುಬಂದಿಲ್ಲ.',
    voiceNetworkErrorMsg: 'ಧ್ವನಿ ಸೇವೆಯಲ್ಲಿ ನೆಟ್‌ವರ್ಕ್ ದೋಷ ಉಂಟಾಗಿದೆ. ದಯವಿಟ್ಟು ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ ಅಥವಾ ಕೆಳಗೆ ಟೈಪ್ ಮಾಡಿ.',
    voiceUnknownErrorMsg: 'ಧ್ವನಿ ಗುರುತಿಸುವಿಕೆ ಪ್ರಾರಂಭಿಸಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ. ದಯವಿಟ್ಟು ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.',
    voiceConfirmHeading: 'ನಿಮ್ಮ ಬೆಳೆ ಪಟ್ಟಿಯನ್ನು ಪರಿಶೀಲಿಸಿ',
    voiceMissingFieldHint: 'ಕಾಣೆಯಾಗಿದೆ — ಪೋಸ್ಟ್ ಮಾಡುವ ಮೊದಲು ಭರ್ತಿ ಮಾಡಿ',
    voiceSelectCropPrompt: 'ಬೆಳೆ ಆಯ್ಕೆಮಾಡಲು ಒತ್ತಿ',
    voiceDecreasePriceAria: 'ದರ ಕಡಿಮೆ ಮಾಡಿ',
    voiceIncreasePriceAria: 'ದರ ಹೆಚ್ಚಿಸಿ',
    voiceDecreaseQtyAria: 'ಪ್ರಮಾಣ ಕಡಿಮೆ ಮಾಡಿ',
    voiceIncreaseQtyAria: 'ಪ್ರಮಾಣ ಹೆಚ್ಚಿಸಿ',
    voiceReplayBtn: 'ಮತ್ತೆ ಕೇಳಿ',
    voiceMuteAudioAria: 'ಧ್ವನಿ ಓದುವಿಕೆ ಮ್ಯೂಟ್ ಮಾಡಿ',
    voiceUnmuteAudioAria: 'ಧ್ವನಿ ಓದುವಿಕೆ ಆನ್ ಮಾಡಿ',
    voiceConfirmAndPostBtn: 'ದೃಢೀಕರಿಸಿ & ಪೋಸ್ಟ್ ಮಾಡಿ',
    voicePostingBtn: 'ಪೋಸ್ಟ್ ಮಾಡಲಾಗುತ್ತಿದೆ...',
    voiceTryAgainBtn: 'ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ',
    voiceReadbackTemplate:
      '{crop}, ಪ್ರತಿ {unit} ಗೆ {price} ರೂಪಾಯಿ, {quantity} {unit}. ಪೋಸ್ಟ್ ಮಾಡಲು ಹಸಿರು ಬಟನ್ ಒತ್ತಿ ಅಥವಾ ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಲು ಕೆಂಪು ಬಟನ್ ಒತ್ತಿ.',
    voiceReadbackIncomplete:
      'ಕೆಲವು ವಿವರಗಳು ಕಾಣೆಯಾಗಿವೆ. ದಯವಿಟ್ಟು ಗುರುತಿಸಲಾದ ವಿವರಗಳನ್ನು ಪರಿಶೀಲಿಸಿ ಭರ್ತಿ ಮಾಡಿ.',
    voiceOutlierSpokenWarning:
      'ಎಚ್ಚರಿಕೆ: ಸಾಮಾನ್ಯ ದರ ಪ್ರತಿ {unit} ಗೆ {price} ರೂಪಾಯಿ ಆಗಿದೆ. ನೀವು ಖಚಿತವಾಗಿ {submittedPrice} ರೂಪಾಯಿ ಪೋಸ್ಟ್ ಮಾಡಲು ಬಯಸುವಿರಾ?',
  },
};

const CATEGORY_KEY_MAP = {
  All: 'catAll',
  Vegetables: 'catVegetables',
  Fruits: 'catFruits',
  'Grains & Pulses': 'catGrains',
  'Coffee & Plantation': 'catCoffee',
  'Leafy Greens': 'catLeafy',
  'Spices & Herbs': 'catSpices',
};

const STATUS_KEY_MAP = {
  Available: 'statusAvailable',
  'Limited Stock': 'statusLimited',
  'Sold Out': 'statusSoldOut',
};

const UNIT_KEY_MAP = {
  kg: 'unitKg',
  quintal: 'unitQuintal',
  dozen: 'unitDozen',
  bunch: 'unitBunch',
  litre: 'unitLitre',
};

export { formatDate };

const LanguageContext = createContext(null);

export function LanguageProvider({ children }) {
  const [lang, setLangState] = useState(() => {
    const saved = localStorage.getItem(LANG_KEY);
    if (saved === 'kn' || saved === 'en') {
      return saved;
    }
    const legacy = localStorage.getItem(LEGACY_LANG_KEY);
    if (legacy === 'kn' || legacy === 'en') {
      localStorage.setItem(LANG_KEY, legacy);
      localStorage.removeItem(LEGACY_LANG_KEY);
      return legacy;
    }
    return 'en';
  });

  const setLang = (nextLang) => {
    const valid = nextLang === 'kn' ? 'kn' : 'en';
    setLangState(valid);
    localStorage.setItem(LANG_KEY, valid);
  };

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.lang = lang === 'kn' ? 'kn' : 'en';
    }
  }, [lang]);

  const t = (key, vars) => {
    let str = TRANSLATIONS[lang]?.[key] ?? TRANSLATIONS.en[key] ?? key;
    if (vars && typeof vars === 'object') {
      for (const [varKey, varVal] of Object.entries(vars)) {
        str = str.replaceAll(`{${varKey}}`, String(varVal ?? ''));
      }
    }
    return str;
  };

  const tCategory = (cat) => t(CATEGORY_KEY_MAP[cat] || cat);
  const tStatus = (status) => t(STATUS_KEY_MAP[status] || status);
  const tUnit = (unit) => t(UNIT_KEY_MAP[unit] || unit);

  return (
    <LanguageContext.Provider value={{ lang, setLang, t, tCategory, tStatus, tUnit, formatDate }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    throw new Error('useLanguage must be used within LanguageProvider');
  }
  return ctx;
}

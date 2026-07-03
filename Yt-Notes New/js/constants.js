const elementClass = Object.freeze({
    YOUTUBE_VIDEO_PLAYER: "video-stream",
});


const ViewUrl = Object.freeze({
    YOUTUBE: "https://www.youtube.com",
});


const AnalyticsEventId = Object.freeze({
    LOAD: 1,    
    BTN_CLICKED: 2,
    
});

const AnalyticsBtnId = Object.freeze({
    YT_LOAD: 1,
    YT_CAPTURE: 3,
    SHOW_CAPTURES: 5,
    DELETE_ALL: 6,
    EXPORT: 7
});

const GA_ENDPOINT = "https://www.google-analytics.com/mp/collect";
const MEASUREMENT_ID = "G-3HGD0WGK2F";
const API_SECRET = "TT550J5MSC-paLmRhKeK_A";


const CaptureBtnFunction = Object.freeze({
    SCREENSHOT: 1, 
    EXPORT: 2, 
    COPY_CLIPBOARD: 3
});
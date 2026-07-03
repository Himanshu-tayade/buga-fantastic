var viewObj;
class View extends EventTarget
{
    static get EVT_IMAGE_CAPTURED() {
        return "EVT_IMAGE_CAPTURED";
    }

    static get EVT_IMAGE_COUNT_UPDATED() {
        return "EVT_IMAGE_COUNT_UPDATED";
    }

    /**
     * @param {PageView} pageView 
     */
    constructor(pageView)
    {
        super();
        if(viewObj)
        {
            throw new Error("View is already instantiated");
        }
        viewObj = this;
        
        this.pageView = pageView;
        this.pageView.addEventListener(View.EVT_IMAGE_CAPTURED, this.OnImageCaptured.bind(this));

        this.arrBlob = [];
        this.arrImageEle = [];

        this.imageDialog;
        this.uCaptureBtnFunction = CaptureBtnFunction.EXPORT;
        window.addEventListener('beforeunload', this.OnTabClosed.bind(this), {capture: true});
    }

    /**
     * @param {number} uFunction 
     */
    SetCaptureButtonFunction(uFunction)
    {
        this.uCaptureBtnFunction = uFunction;
    }

    /**
     * @returns {number}  
     */
    GetCaptureButtonFunction()
    {
        return this.uCaptureBtnFunction;
    }

    /**
     * @param {Event} e 
     */
    OnTabClosed(e)
    {
        if(this.arrBlob.length > 0)
        {
            e.preventDefault();
            e.returnValue = 'Captured images will be lost.';
        }       
    }

    InsertScreenshotBtn()
    {
        this.pageView.InsertScreenshotBtn();
    }

    /**
     * @param {Event} e 
     */
    OnImageCaptured(e)
    {
        async function ClipboardBlob(blob) {
            const clipboardItemInput = new ClipboardItem({ "image/png": blob });
            await navigator.clipboard.write([clipboardItemInput]);
        }

        console.log("Event recieved");
        console.log(e);

        this.arrBlob.push(e.detail);
        this.pageView.UpdateCount(this.arrBlob.length);
        this.UpdatePopupState();
        console.log("Event recieved");
        console.log(e);
    }

    Export()
    {
        if(this.arrBlob.length == 0)
            return;

        const oPageSize = this.pageView.GetPageSize();

        const {jsPDF} = jspdf;
        const doc = new jsPDF({
            "orientation": "l",
            "format" : [oPageSize["width"], oPageSize["height"]],
            "unit" : "pt"
        });


        doc.setFontSize(10);

        const oImageRect = this.pageView.GetImageRect();
        let image = new Image();
        image.src =  URL.createObjectURL(this.arrBlob[0]);
        doc.addImage(image, "png", oImageRect["x"], oImageRect["y"], oImageRect["width"], oImageRect["height"], null, "SLOW");

        // this.AddWatermarkLink(doc);
        
        for(let i = 1; i < this.arrBlob.length; i++)
        {
            let image = new Image();
            image.src =  URL.createObjectURL(this.arrBlob[i]);
            doc.addPage([oPageSize["width"], oPageSize["height"]], "l");
            doc.addImage(image, "png", oImageRect["x"], oImageRect["y"], oImageRect["width"], oImageRect["height"], null, "SLOW");
            // this.AddWatermarkLink(doc);
        }
        doc.save(`majorYt_${Date.now()}.pdf`);
    }

    ShowPages()
    {
        if(!this.imageDialog)
        {
            this.imageDialog = new ImageDialog(this.arrBlob);
            this.imageDialog.addEventListener(ImageDialog.EVT_SAVE_CLICKED, this.OnImageDialogSaveClicked.bind(this));
        }
        else
        {
            this.imageDialog.SetBlobs(this.arrBlob);
        }
        
        this.imageDialog.ShowHide(true);
    }

    /**
     * @param {Event} e 
     */
    OnImageDialogSaveClicked(e)
    {
        this.arrBlob = e.detail;
        this.pageView.UpdateCount(this.arrBlob.length);
        this.UpdatePopupState();
    }

    DeleteAll()
    {
        this.arrBlob = [];
        this.pageView.UpdateCount(0);
        this.UpdatePopupState();
    }

    UpdatePopupState()
    {
        this.dispatchEvent(new CustomEvent(View.EVT_IMAGE_COUNT_UPDATED, {detail: this.arrBlob.length}));
    }
}

class PageView extends EventTarget
{
    constructor()
    {
        super();
        this.btnScreenShot;
        this.countBubble;
        this.container;
    }

    CreateScreenshotBtn()
    {
        this.container = document.createElement("div");
        this.container.className = "snap-screenshot-btn-container"

        this.btnScreenShot = document.createElement("img");
        this.btnScreenShot.src = chrome.runtime.getURL("./icons/capture.png");
        this.btnScreenShot.className = "snap-screenshot-btn ytp-button";
        this.btnScreenShot.id = "snap-screenshot-btn";
        this.btnScreenShot.title = "Capture with YtNotes";
        this.container.appendChild(this.btnScreenShot);
    }

    CreateCountBubble()
    {
        this.countBubble = document.createElement("span");
        this.countBubble.className = "snap-count-bubble";
        this.container.appendChild(this.countBubble);
    }

    /**
     * @param {number} uCount 
     */
    UpdateCount(uCount)
    {
        if(!this.countBubble)
            this.CreateCountBubble();
        if(uCount == 0)
        {
            this.countBubble.classList.remove("visible");
            this.countBubble.classList.add("hidden");
        }
        else
        {
            this.countBubble.innerHTML = uCount;
            this.countBubble.classList.add("visible");
            this.countBubble.classList.remove("hidden");
        }
    }
}


class YTPageView extends PageView
{
    constructor()
    {
        super();
        
        this.imageFormat = ".png";
        this.CaptureScreenshotThrottled = GetThrottleFunction(this.CaptureScreenshot.bind(this), 200); 

        this.uTopSpacing = 5;
        this.uHorizontalSpacing = 5;

        //a4 landscape
        this.uPageWidth = 842;
        this.uPageHeight = 595;
    }

    GetPageSize()
    {
        return {
            "width" : this.uPageWidth, 
            "height": this.uPageHeight
        }
    }

    GetImageRect()
    {
        return {
            "x": this.uHorizontalSpacing,
            "y": this.uTopSpacing,
            "width" : this.uPageWidth - 2 * this.uHorizontalSpacing,
            "height" : Math.floor(this.uPageWidth * 9 /16) //since YT player mostly is 16:9 
        }
    }

    GetWatermarkLinkRect()
    {
        return {
            "x": this.uHorizontalSpacing, 
            "y": this.uPageHeight - 10,
            "width" : this.uPageWidth - 2 * this.uHorizontalSpacing,
            "height": 10
        }
    }

    CreateScreenshotBtn()
    {
        super.CreateScreenshotBtn();
        this.btnScreenShot.classList.add("ytp-button");
    }

    InsertScreenshotBtn()
    {
        this.CreateScreenshotBtn();
        
        const bottomControls = document.getElementsByClassName("ytp-right-controls")[0];
        if (bottomControls) 
        {
            bottomControls.prepend(this.container);
        }
        else
        {
            //add it as a fab btn
        }

        this.btnScreenShot.addEventListener('click', () => {
            Analytics.SendEvent(AnalyticsEventId.BTN_CLICKED, AnalyticsBtnId.YT_CAPTURE);
            this.CaptureScreenshotThrottled();
        });
    }

    CaptureScreenshot() 
    {
        const title = `screenshot${Date.now()}${this.imageFormat}`;
    
        const player = document.getElementsByClassName(elementClass.YOUTUBE_VIDEO_PLAYER)[0];
    
        const canvas = document.createElement("canvas");
        canvas.width = player.videoWidth;
        canvas.height = player.videoHeight;
        canvas.getContext('2d').drawImage(player, 0, 0, canvas.width, canvas.height);
    
        const downloadLink = document.createElement("a");
        downloadLink.download = title;
    
        canvas.toBlob(async (blob) => {
            this.dispatchEvent(new CustomEvent(View.EVT_IMAGE_CAPTURED, {detail: blob})); 
            
        }, 'image/' + this.imageFormat);
    }
}



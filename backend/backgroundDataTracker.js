const connect = require("./databaseInterface.js");
const { getInverterJson } = require("./inverterInterface.js");

const HISTORY_LIMIT_IN_MONTHS = 6;
const CLEANUP_TIME_INTERVAL = 24 * 60 * 60 * 1000; //once a day

let inverterDataTrackingInterval;
let cleanupInterval;

const inverterDataTrackingTimeInterval = process.env.INVERTER_DATA_TRACKING_INTERVAL;

function prepareForTracking(){
    const preparePromise = new Promise((resolve, reject) => {
        connect.connect().then((value) => {
            resolve(value);
        }, (reason) => {
            reject();
        });
    });

    return preparePromise;
}

function startAllIntervals(){
    startCleanupInterval();
    return startInverterDataTrackingInterval();
}

function stopAllIntervals(){
    clearInterval(cleanupInterval);
    return stopInverterDataTrackingInterval();
}

function deleteOldData(){
    return connect.deleteEntriesOlderThan(HISTORY_LIMIT_IN_MONTHS).then((deletedEntries) => {
        console.log(`deleted ${deletedEntries} entries older than ${HISTORY_LIMIT_IN_MONTHS} months`);
    }, (reason) => {
        console.error(reason);
    });
}

function startCleanupInterval(){
    cleanupInterval = setInterval(deleteOldData, CLEANUP_TIME_INTERVAL);
}

function startInverterDataTrackingInterval(){
    inverterDataTrackingInterval = setInterval(() => {
        console.log('tracking' + inverterDataTrackingTimeInterval);

        getInverterJson().then((value) => {
            
            connect.createNewInverterEntry(value).then(() => {}, (reason) => {
                console.error(reason);
            } );

        }, (reason) => {
            console.error("inverter not reachable:", reason.message);
        });

    }, Number.parseInt(inverterDataTrackingTimeInterval));

    return inverterDataTrackingInterval;
    
}

function stopInverterDataTrackingInterval(){

    clearInterval(inverterDataTrackingInterval);

}

module.exports = {
    prepareForTracking,
    startAllIntervals,
    stopAllIntervals,
    deleteOldData
}
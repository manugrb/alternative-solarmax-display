const datafetcher = require('./datafetcher.js');

function getInverterJson(){

    const inverterJsonPromise = new Promise((resolve, reject) => {

        datafetcher.getRawInverterData().then((value) => {

	        const jsonData = value;

            const solarPower = jsonData['plantPower'];
            const housePowerUsage = jsonData['usagePower'];
            const gridPower = jsonData['gridPower'];
            const batteryPower = jsonData['batteryPower'];
            const batteryCharge = jsonData['batterySoC'] * 0.01 * jsonData['batteryCapacity'];
            const batteryCapacity = jsonData['batteryCapacity'];

            const inverterJson = {
                "solarPower": solarPower,
                "housePower": housePowerUsage,
                "gridPower": gridPower,
                "batteryPower": batteryPower,
                "batteryCharge": batteryCharge,
                "batteryCapacity": batteryCapacity
            }

            resolve(inverterJson);

        }).catch(reject);
    

    });

    return inverterJsonPromise;

}

exports.getInverterJson = getInverterJson;


function getHistoricData(dateString){

    const historicInverterDataPromise = new Promise((resolve, reject) => {

        datafetcher.getRawHistoricInverterData(dateString).then((value) => {

            jsonData = JSON.parse(value.trim());

            const solarPower = jsonData[0];
            const housePowerUsage = jsonData[1];
            const gridPower = jsonData[2];
            const batteryPower = jsonData[3];

            const historicJson = {
                "solarPower": solarPower,
                "housePower": housePowerUsage,
                "gridPower": gridPower,
                "batteryPower": batteryPower
            }
            
            resolve(historicJson);

        }).catch(reject);

    });

    return historicInverterDataPromise;

}

exports.getHistoricData = getHistoricData;
//This is a unit test for databaseInterface


const { connect, createNewInverterEntry, tearDownConnection, getEntriesInInterval, setInverterDataTableName, getEntriesBetweenMoments, getEntriesOfLastTime, getEntriesSince, deleteEntriesOlderThan } = require("../databaseInterface");
const mysql = require("mysql");

describe('databaseInterface unit test', () => {

    it('sets the tableName', () => {
        expect(setInverterDataTableName("testInverterTable")).toBe("testInverterTable");
    });

    it('connects to database', () => {

        return expect(connect()).resolves.toBe(true);

    });

    it('inserts new entry into database', () => {

        const dataObject = {
            solarPower: 0,
            housePower: 0,
            gridPower: 0,
            batteryPower: 0,
            batteryCharge: 0,
            batteryCapacity: 0
        }

        return createNewInverterEntry(dataObject).then((value) => {
            expect(value.affectedRows).toBe(1);
        });

    });

    it('does not allow wrong data to get into the database', () => {

        const dataObject = {
            solarPower: -1,
            housePower: -1,
            gridPower: -1,
            batteryPower: -1,
            batteryCharge: -1,
            batteryCapacity: -1
        }

        return expect(createNewInverterEntry(dataObject)).rejects.toBeDefined();
    });

    describe('databaseInterface data getter functions', () => {

        let responseTimestamp;

        beforeEach(() => {

            const dataObject = {
                solarPower: 100,
                housePower: 200,
                gridPower: 300,
                batteryPower: 400,
                batteryCharge: 500,
                batteryCapacity: 600
            }
    
            return createNewInverterEntry(dataObject).then((value) => {
                responseTimestamp = Date.now();
            });

        });

        it('selects right entries in interval', () => {

            const firstMoment = Math.round((responseTimestamp - 2500) / 1000); //get all entries of the last 3 sec after receiving the response

            return getEntriesInInterval(firstMoment, 3).then((value) => {
                delete value[1].time; //required to check against jsonObject also the time is already checked by checking how many entries are returned.
                expect(value[1]).toEqual({
                    solarPower: 100,
                    housePower: 200,
                    gridPower: 300,
                    batteryPower: 400,
                    batteryCharge: 500,
                    batteryCapacity: 600,
                });
                expect(value.length).toBe(2); // we're checking to see 2 entries because we inserted 2 times 
            });

        });

        it('selects right entries between moments', () => {

            const firstMoment = Math.round((responseTimestamp - 2500) / 1000);
            const lastMoment = Math.round(Date.now() / 1000);

            return getEntriesBetweenMoments(firstMoment, lastMoment).then((value) => {
                delete value[1].time; //required to check against jsonObject also the time is already checked by checking how many entries are returned.
                expect(value[1]).toEqual({
                    solarPower: 100,
                    housePower: 200,
                    gridPower: 300,
                    batteryPower: 400,
                    batteryCharge: 500,
                    batteryCapacity: 600,
                });
                expect(value.length).toBe(3);
             });

        });

        it('selects right entries of last x time', () => {

            return getEntriesOfLastTime(4).then((value) => {
                delete value[1].time; //required to check against jsonObject also the time is already checked by checking how many entries are returned.
                expect(value[1]).toEqual({
                    solarPower: 100,
                    housePower: 200,
                    gridPower: 300,
                    batteryPower: 400,
                    batteryCharge: 500,
                    batteryCapacity: 600,
                });
                expect(value.length).toBe(4);
            });

        });

        it('selects right entries since x', () => {

            const firstMoment = Math.round((responseTimestamp - 2500) / 1000);

            return getEntriesSince(firstMoment).then((value) => {
                delete value[1].time; //required to check against jsonObject also the time is already checked by checking how many entries are returned.
                expect(value[1]).toEqual({
                    solarPower: 100,
                    housePower: 200,
                    gridPower: 300,
                    batteryPower: 400,
                    batteryCharge: 500,
                    batteryCapacity: 600,
                });
                expect(value.length).toBe(5);
            });

        });

    });

    describe('deleteEntriesOlderThan', () => {

        let testConnection;
        const query = (sql) => new Promise((resolve, reject) => {
            testConnection.query(sql, (err, result) => err ? reject(err) : resolve(result));
        });

        beforeAll(() => {
            testConnection = mysql.createConnection({
                host: process.env.DATABASEHOST,
                user: process.env.DATABASEUSER,
                password: process.env.PASSWORD,
                database: process.env.DATABASENAME
            });
        });

        afterAll(async () => {
            await query("DELETE FROM testInverterTable WHERE solarPower IN (7001, 7002);");
            testConnection.end();
        });

        it('deletes only entries older than the limit', async () => {

            await query(`INSERT INTO testInverterTable (time, solarPower) VALUES
                (DATE_SUB(DATE_SUB(NOW(), INTERVAL 6 MONTH), INTERVAL 1 DAY), 7001),
                (DATE_ADD(DATE_SUB(NOW(), INTERVAL 6 MONTH), INTERVAL 1 DAY), 7002);`);

            await deleteEntriesOlderThan(6);

            const remaining = await query("SELECT solarPower FROM testInverterTable WHERE solarPower IN (7001, 7002);");
            expect(remaining.map((entry) => entry.solarPower)).toEqual([7002]);

        });

        it.each([0, -1, 1.5, undefined, "6"])('rejects the invalid limit %p', (months) => {
            return expect(deleteEntriesOlderThan(months)).rejects.toThrow("positive integer");
        });

    });

    it('tears down database', () => {

        tearDownConnection();

        const dataObject = {
            solarPower: 0,
            housePower: 0,
            gridPower: 0,
            batteryPower: 0,
            batteryCharge: 0,
            batteryCapacity: 0
        }

        return expect(createNewInverterEntry(dataObject)).rejects.toBeDefined();

    });

});
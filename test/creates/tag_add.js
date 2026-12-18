const orez = require("../../orez");
const nock = require('nock');
require('should');

const zapier = require('zapier-platform-core');

const App = require('../../index');
const appTester = zapier.createAppTester(App);

describe('Create - tag_add', () => {
  zapier.tools.env.inject();

  it('should create an object', async () => {
    const bundle = {
      authData: {
        access_token: process.env.ACCESS_TOKEN,
        refresh_token: process.env.REFRESH_TOKEN,
      },

      inputData: {
        entity_type: "booking",
        entity_id: "orp1",
        name: "test tag",
      },
    };

    nock(process.env.API_ROOT)
      .get('/v2/tags')
      .query({
        entity_type: "booking",
        entity_id: 1
      })
      .reply(200, orez.MockList([]));
    
    nock(process.env.API_ROOT)
      .post('/v2/tags')
      .reply(200, App.creates['tag_add'].operation.sample);

    const result = await appTester(
      App.creates['tag_add'].operation.perform,
      bundle
    );
    result.should.not.be.an.Array();
  });

  it('should list quote choices by guest and dates', async () => {
    const bundle = { authData: { access_token: process.env.ACCESS_TOKEN }, inputData: { entity_type: "quote" } };

    nock(process.env.API_ROOT)
      .get('/v2/quotes')
      .query((q) => q.include_guest === "true" && q.since_utc !== undefined && q.created_since_utc === undefined)
      .reply(200, orez.MockList([
        { id: 42, arrival: "2027-02-01", departure: "2027-02-05", guest: { first_name: "Ann", last_name: "Lee" } },
        { id: 43, arrival: "2027-03-01", departure: "2027-03-03" },
      ]));

    const field = await appTester(App.creates['tag_add'].operation.inputFields[1], bundle);
    field.choices.should.eql([
      { value: 42, label: `Ann Lee (${new Date("2027-02-01").toDateString()} to ${new Date("2027-02-05").toDateString()})` },
      { value: 43, label: `ORQ43 (${new Date("2027-03-01").toDateString()} to ${new Date("2027-03-03").toDateString()})` },
    ]);
  });

  it('should list an inquiry without dates by its ID', async () => {
    const bundle = { authData: { access_token: process.env.ACCESS_TOKEN }, inputData: { entity_type: "inquiry" } };

    nock(process.env.API_ROOT)
      .get('/v2/inquiries')
      .query((q) => q.include_guest === "true" && q.since_utc !== undefined && q.created_since_utc === undefined)
      .reply(200, orez.MockList([{ id: 7, arrival: null, departure: null }]));

    const field = await appTester(App.creates['tag_add'].operation.inputFields[1], bundle);
    field.choices.should.eql([{ value: 7, label: "ORI7" }]);
  });
});

const orez = require("./orez");

const datedChoiceLabel = (prefix, item) => {
  const who = item.guest && item.guest.last_name ? item.guest.first_name + " " + item.guest.last_name : prefix + item.id;
  return item.arrival && item.departure ? `${who} (${new Date(item.arrival).toDateString()} to ${new Date(item.departure).toDateString()})` : who;
};

const getEntityIdInputByType = async (z, bundle, type, fieldKey, helpText) => {
  var resource = "v2/";
  var itemMap;

  switch (type)
  {
    case "booking":
      resource += "bookings?include_guest=true&since_utc=" + orez.AddDays(new Date(), -180).toJSON();
      itemMap = (booking) => {
        return { value: booking.id, label: datedChoiceLabel("ORB", booking) };
      };
      break;

    case "contact":
    case "guest":
      resource += "guests?created_since_utc=" + orez.AddDays(new Date(), -180).toJSON();
      itemMap = (guest) => {
        return { value: guest.id, label: `${guest.first_name} ${guest.last_name}` };
      };
      break;

    case "owner":
      resource += "owners";
      itemMap = (owner) => {
        return { value: owner.id, label: owner.name };
      };
      break;

    case "property":
      resource += "properties";
      itemMap = (property) => {
        return { value: property.id, label: property.name };
      };
      break;

    case "quote":
      resource += "quotes?include_guest=true&since_utc=" + orez.AddDays(new Date(), -180).toJSON();
      itemMap = (quote) => {
        return { value: quote.id, label: datedChoiceLabel("ORQ", quote) };
      };
      break;

    case "inquiry":
      resource += "inquiries?include_guest=true&since_utc=" + orez.AddDays(new Date(), -180).toJSON();
      itemMap = (inquiry) => {
        return { value: inquiry.id, label: datedChoiceLabel("ORI", inquiry) };
      };
      break;
  }

  //z.console.log("getEntityIdInputByType -> Resource", resource);

  return orez.GetItems(z, bundle, resource)
    .then((items) => {
      var field = {
        key: fieldKey || 'entity_id',
        label: type.charAt(0).toUpperCase() + type.substring(1) + " ID",
        type: 'integer',
        required: true,
        choices: items.map(itemMap),
        list: false,
        altersDynamicFields: false,
        helpText: helpText
      };

      //z.console.log("getEntityIdInputByType -> field", field);

      return field;
    });
};

const getEntityIdInput = async (z, bundle) => {
  if (bundle.inputData.entity_type)
    return getEntityIdInputByType(z, bundle, bundle.inputData.entity_type);
  else
    return {
      key: 'entity_id',
      label: "Item ID",
      type: 'integer',
      required: true,
      choices: [],
      list: false,
      altersDynamicFields: false,
    };
};

const getFieldDefinitionEntityInputs = async (z, bundle) => {
  if (bundle.inputData.field_definition_id)
    return orez.GetItems(z, bundle, "v2/fielddefinitions/" + bundle.inputData.field_definition_id)
      .then((fieldDefinitions) => {
        if (fieldDefinitions.length > 0) {
          const fieldDefinition = fieldDefinitions[0];

          if (fieldDefinition.type == "account") {
            return [
              { key: "entity_type", computed: true, default: "user" },
              { key: "entity_id", computed: true, default: 1 }
            ];
          }

          var fields = [];

          if (fieldDefinition.type == "contact")
            fields.push({ key: "entity_type", computed: true, default: "guest" });
          else
            fields.push({ key: "entity_type", computed: true, default: fieldDefinition.type });

          return getEntityIdInputByType(z, bundle, fieldDefinition.type)
            .then((idField) => {
              idField.helpText = `The ${fieldDefinition.type} for which to clear the "${fieldDefinition.name}" custom field.`;
              fields[fields.length] = idField;

              return fields;
            });
        }
        else {
          return [];
        }
      });
  else
    return {
      key: 'entity_id',
      label: "Item ID",
      type: 'integer',
      required: true,
      choices: [],
      list: false,
      altersDynamicFields: false,
    };
};

const buildPerformSubscribe = (body) => {
  return async (z, bundle) => {
    const fullBody = {
      ...body,
      webhook_url: bundle.targetUrl,
      category: bundle.inputData.category_type
    };

    return orez.PostItem(z, bundle, {
      resource: `v2/webhooksubscriptions`,
      body: fullBody
    });
  };
};

const performUnsubscribe = async (z, bundle) => {
  return orez.DeleteItem(z, bundle, `v2/webhooksubscriptions/${bundle.subscribeData.id}`);
};

const getWebhookCategoriesInput = async (z, bundle, type) => {

  return orez.GetItems(z, bundle, `v2/webhooksubscriptions/categories`).then(
    (items) => {
      var item = items[0];
      var values = [];
      switch (type) {
        case "property":
          values = item.Property;
          break;
        case "contact":
          values = item.Contact
          break;
        case "booking":
          values = item.Booking
          break;
      }

      var field = {
        key: 'category_type',
        label: "Category",
        type: 'string',
        required: false,
        choices: values.map((val) => { return { value: val, label: val.charAt(0).toUpperCase() + val.substring(1) }; }),
        list: false,
        altersDynamicFields: true,
        helpText: `Limit the webhooks to specific category, skip selection if you want to receive all webhooks`
      };

      return field;
    });
};

module.exports = {
  GetFieldDefinitionEntityInputs: getFieldDefinitionEntityInputs,
  GetEntityIdInputByType: getEntityIdInputByType,
  GetEntityIdInput: getEntityIdInput,
  BuildPerformSubscribe: buildPerformSubscribe,
  PerformUnsubscribe: performUnsubscribe,
  GetWebhookCategoriesInput: getWebhookCategoriesInput,
};
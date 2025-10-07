import { reactive } from "vue";

export const registrationOptions = reactive({
    registrationOption: "NewDomain",
    additionalDomain: false,
    selectedExtension: null,
    afterLoading: false,
    messageLabel: null,
  });
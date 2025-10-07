import { reactive } from "vue";
import { registrationOptions } from '@/components/registrationOptions'
export const registrationValues = reactive({
  searchedDomain: null,
  domainExtension: null,
  billingterm: "Annually",
  intention: "NewDomain",
  addCartNew: false,
  addCartTransfer: false,
  addCartExisting: false,
  additionalDomain: null,
  nextStep: null,
  eppCode: null,
  domain_items: {},
  setRegistrationOptionSignals: () => {
    registrationOptions.selectedExtension = registrationValues.domainExtension;
  },
});
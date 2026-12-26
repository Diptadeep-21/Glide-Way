import acBusImg from '../assets/acbus.png';
import nonAcBusImg from '../assets/nonacbus.png';
import sleeperBusImg from '../assets/sleeperbus.png';
import volvoBusImg from '../assets/volvobus1.png';
import primoBusImg from '../assets/primobus.png';
import govtBusImg from '../assets/govtbus.png';
import defaultBusImg from '../assets/bus11.png';

const BUS_TYPE_IMAGES = {
  AC: acBusImg,
  'Non-AC Seater': nonAcBusImg,
  Sleeper: sleeperBusImg,
  Volvo: volvoBusImg,
  Primo: primoBusImg,
  Govt: govtBusImg,
};

export const getBusFallbackImage = (busType) => {
  return BUS_TYPE_IMAGES[busType] || defaultBusImg;
};

export const resolveBusImage = (bus) => {
  if (bus?.image && bus?.imageUrl) {
    return bus.imageUrl;
  }
  return getBusFallbackImage(bus?.busType);
};

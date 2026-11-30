import { createApp } from 'vue';
import {
  Button,
  Cell,
  CellGroup,
  Empty,
  Field,
  Icon,
  Loading,
  NavBar,
  Progress,
  Slider,
  Tabbar,
  TabbarItem,
  Tag,
} from 'vant';
import 'vant/lib/index.css';
import './styles/tokens.css';
import App from './App.vue';
import { router } from './router';

createApp(App)
  .use(router)
  .use(Button)
  .use(Cell)
  .use(CellGroup)
  .use(Empty)
  .use(Field)
  .use(Icon)
  .use(Loading)
  .use(NavBar)
  .use(Progress)
  .use(Slider)
  .use(Tabbar)
  .use(TabbarItem)
  .use(Tag)
  .mount('#app');

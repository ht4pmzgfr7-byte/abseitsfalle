import { render } from 'preact';
import '@fontsource-variable/big-shoulders-display';
import '@fontsource-variable/archivo/wdth.css';
import './styles/tokens.css';
import './styles/base.css';
import './ui/ui.css';
import './app/app.css';
import { App } from './app/App';
import { devStart } from './app/dev';

devStart();
render(<App />, document.getElementById('app')!);

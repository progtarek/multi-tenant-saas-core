import base from '@core/config/eslint';
import next from '@core/config/eslint-next';

export default [...base, ...next, { ignores: ['.next/**'] }];

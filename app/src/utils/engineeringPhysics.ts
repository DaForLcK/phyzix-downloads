import type { EngineeringModel } from '../data/engineeringModels';
export interface Reading { label: string; value: number; unit: string }
export interface EngineeringResult { readings: Reading[]; meets: boolean; formula: string; explanation: string; level: number }
export function evaluateEngineeringModel(model: EngineeringModel, values: number[]): EngineeringResult {
  const [a,b,c] = values;
  const s = model.spec || {};
  const reading = (label:string,value:number,unit:string):Reading => ({label,value,unit});
  const result = (readings:Reading[],meets:boolean,formula:string,explanation:string,level=.5):EngineeringResult => ({readings,meets,formula,explanation,level:Math.max(0,Math.min(1,level))});
  switch(model.kind) {
    case 'hovercraft': {
      const force=c*b,weight=a*10;
      return result([reading('Необходимое давление',weight/b,'Па'),reading('Поддерживающая сила',force,'Н'),reading('Запас подъёмной силы',force-weight,'Н')],force>=weight-1e-8&&force<=weight*1.2+1e-8,'Fпод = ΔpS; Δpравн = mg/S','Вентилятор поддерживает избыточное давление под гибкой юбкой. Подушка удерживает судно без колёс.',force/weight/2);
    }
    case 'buoyancy': {
      const lift=1025*10*b, weight=a*10, pressure=1025*10*c;
      return result([reading('Сила Архимеда',lift/1000,'кН'),reading('Вес',weight/1000,'кН'),reading('Избыточное давление',pressure/1e6,'МПа')],Math.abs(lift-weight)/weight<=.05 && pressure<=s.pressureLimit,'Fₐ = ρgV; Fт = mg; p = ρgh',lift>weight*1.05?'Аппарат стремится всплыть.':lift<weight*.95?'Аппарат стремится погрузиться.':'Почти нейтральная плавучесть: балласт компенсирует выталкивание.',weight/lift);
    }
    case 'support': {
      const pressure=a*10/b, resistance=s.friction*a*10;
      return result([reading('Давление на опору',pressure,'Па'),reading('Сопротивление движению',resistance,'Н'),reading('Результирующая сила',c-resistance,'Н')],pressure<=s.limit && c>=resistance,'p = mg/S; Fсопр = μmg',pressure>s.limit?'Площадь опоры мала для выбранного условного грунта.':'Увеличение площади уменьшает давление без изменения веса.',pressure/s.limit);
    }
    case 'lever': {
      const force=a*b/c;
      return result([reading('Выходная сила',force,'Н'),reading('Момент привода',a*b/100,'Н·м'),reading('Выигрыш в силе',b/c,'раз')],force>=s.load,'F₁l₁ = F₂l₂; F₂ = F₁l₁/l₂','Длинное входное плечо повышает силу на выходе, уменьшая перемещение.',force/(2*s.load));
    }
    case 'hydraulic': {
      const pressure=a/(b/10000), force=pressure*c/10000, stroke=.2*b/c;
      return result([reading('Давление жидкости',pressure/1e6,'МПа'),reading('Сила большого поршня',force,'Н'),reading('Ход большого поршня',stroke*100,'см')],force>=s.load && pressure<=s.limit,'p = F₁/S₁ = F₂/S₂; S₁h₁ = S₂h₂','Выигрыш в силе оплачивается уменьшением хода: в идеальной модели работа сохраняется.',force/(2*s.load));
    }
    case 'thermal': {
      const heat=s.direction<0?Math.min(a*c,b*s.c*(s.initial-s.ambient)):a*c;
      const temperature=s.initial+s.direction*heat/(b*s.c);
      return result([reading('Переданная теплота',heat/1000,'кДж'),reading('Изменение температуры по модулю',Math.abs(temperature-s.initial),'°C'),reading('Итоговая температура',temperature,'°C')],temperature>=s.low-1e-8 && temperature<=s.high+1e-8,'Q = Pt = cmΔT','Энергия распределяется по массе среды. При той же мощности большая масса меняет температуру медленнее.',(temperature-20)/100);
    }
    case 'gas': {
      const pressure=c*8.31*a/(b/1000), energy=2.5*c*8.31*a;
      return result([reading('Давление',pressure/1000,'кПа'),reading('Внутренняя энергия',energy,'Дж'),reading('Концентрация',c*6.022e23/(b/1000)/1e25,'10²⁵ 1/м³')],pressure<=s.limit,'pV = nRT; U = 2,5nRT','Повышение температуры при неизменных количестве газа и объёме повышает давление.',b/30);
    }
    case 'transmission': {
      const incoming=a*c, passed=incoming*b/100;
      return result([reading('Падающая мощность',incoming,'Вт'),reading('Прошедшая мощность',passed,'Вт'),reading('Поглощённая мощность',incoming-passed,'Вт')],passed<=s.limit,'Pпрош = ISτ; Pпогл = IS(1 − τ)','Тонировка меняет долю прошедшего света; поглощённая энергия нагревает стекло.',b/100);
    }
    case 'optics': {
      const sin=a*Math.sin(c*Math.PI/180)/b, tir=sin>1;
      const critical=a>b?Math.asin(b/a)*180/Math.PI:90;
      return result([reading('Угол падения',c,'°'),reading(tir?'Угол отражения':'Угол преломления',tir?c:Math.asin(sin)*180/Math.PI,'°'),reading(a>b?'Критический угол':'Отношение n₁/n₂',a>b?critical:a/b,a>b?'°':'')],tir,'n₁ sin α = n₂ sin β; sin αкр = n₂/n₁',tir?'Луч полностью отражается внутрь первой среды.':'Луч проходит во вторую среду; полное внутреннее отражение ещё не достигнуто.',c/90);
    }
    case 'radiation': {
      const power=5.67e-8*b*c*(a**4-293**4), wavelength=2898/a;
      return result([reading('Чистая мощность излучения',power,'Вт'),reading('Максимум спектра',wavelength,'мкм'),reading('Температура поверхности',a-273.15,'°C')],wavelength>=8 && wavelength<=14,'P = εσS(T⁴ − T₀⁴); λmax = 2898/T','Степень черноты меняет мощность сигнала, а температура сдвигает максимум спектра.',(a-250)/250);
    }
    case 'electric': {
      const current=a/b,power=a*current;
      return result([reading('Сила тока',current,'А'),reading('Мощность',power,'Вт'),reading('Количество теплоты',power*c/1000,'кДж')],power<=s.limit,'I = U/R; P = UI; Q = I²Rt','При неизменном напряжении уменьшение сопротивления увеличивает ток и мощность.',power/s.limit);
    }
    case 'thrust': {
      const force=b*c,acceleration=force/a-10;
      return result([reading('Тяга',force/1000,'кН'),reading('Вес ступени',a*10/1000,'кН'),reading('Ускорение вверх',acceleration,'м/с²')],force>=a*10,'Fтяги = ṁu; a = Fтяги/m − g','Тяга появляется при передаче импульса истекающему газу. При спуске положительное ускорение вверх уменьшает скорость падения.',force/(a*20));
    }
    case 'lift': {
      const acceleration=b/a-10, distance=acceleration*c*c/2;
      return result([reading('Ускорение вверх',acceleration,'м/с²'),reading('Вес',a*10,'Н'),reading('Перемещение из покоя',distance,'м')],Math.abs(acceleration)<=s.limit+1e-8,'F − mg = ma; s = at²/2','Когда подъёмная сила равна весу, ускорение нулевое. Отрицательное перемещение означает движение вниз из состояния покоя.',.5+acceleration/20);
    }
    case 'braking': {
      const deceleration=b/c, force=a*deceleration, energy=a*b*b/2;
      return result([reading('Среднее тормозящее усилие',force,'Н'),reading('Замедление',deceleration,'м/с²'),reading('Начальная кинетическая энергия',energy,'Дж')],deceleration<=s.limit+1e-8,'FсрΔt = mΔv; Eк = mv²/2','Увеличение времени остановки снижает среднюю силу при том же изменении импульса.',deceleration/s.limit);
    }
    case 'wave': {
      const amplitude=2*a*Math.abs(Math.cos(c*Math.PI/360));
      return result([reading('Результирующая амплитуда',amplitude,'усл. ед.'),reading('Длина звуковой волны',343/b,'м'),reading('Остаточная доля амплитуды',amplitude/a*100,'%')],amplitude<=a*.2+1e-8,'Aрез = 2A |cos(φ/2)|; λ = v/f','При фазовом сдвиге 180° равные волны взаимно гасятся в выбранной точке.',amplitude/(2*a));
    }
    case 'oscillator': {
      const r=b/a,gain=1/Math.sqrt((1-r*r)**2+(2*c*r)**2);
      return result([reading('Нормированное усиление',gain,'раз'),reading('Отношение частот',r,''),reading('Период воздействия',1/b,'с')],gain<=2,'K = 1/√((1 − r²)² + (2ζr)²); r = f/f₀','Возле собственной частоты отклик усиливается. Затухание ограничивает резонанс.',Math.min(1,gain/3));
    }
    case 'echo': {
      const time=2*b/s.speed*1e6,lambda=s.speed/(a*1e6);
      return result([reading('Возврат эха',time,'мкс'),reading('Длина волны',lambda*1000,'мм'),reading('Максимальная дальность окна',s.speed*c*1e-6/2,'м')],time<=c+1e-8,'t = 2d/v; λ = v/f','Деление на два учитывает путь сигнала до отражателя и обратно.',time/c);
    }
    case 'loop': {
      const velocity2=2*10*(c-2*b),normal=velocity2>=0?a*(velocity2/b-10):0;
      return result([reading('Скорость наверху (при достижении)',Math.sqrt(Math.max(0,velocity2)),'м/с'),reading('Расчётная реакция рельса',normal,'Н'),reading('Минимальная высота старта',2.5*b,'м')],c>=2.5*b,'v² = 2g(h − 2R); N + mg = mv²/R',c<2*b?'Энергии не хватает даже для достижения верхней точки.':normal<0?'Для контакта потребовалось бы притяжение к рельсу: в этой модели контакт теряется.':'Реакция рельса неотрицательна: условие контакта выполнено.',c/(3*b));
    }
    case 'gimbal': {
      const angle=b/c,frequency=Math.sqrt(c/a)/(2*Math.PI);
      return result([reading('Установившаяся ошибка',angle*180/Math.PI,'°'),reading('Собственная частота',frequency,'Гц'),reading('Возвратный момент в равновесии',b,'Н·м')],angle*180/Math.PI<=2,'Iθ″ + 2ζ√(kI)θ′ + kθ = M; θуст = M/k','Мотор поворачивает камеру по сигналу датчика. Инерция меняет переходный процесс, а коэффициент обратной связи — ошибку направления.',angle/(2*Math.PI/180));
    }
    case 'wing': {
      const force=c*1.2*a*a*b/2;
      return result([reading('Подъёмная сила',force/1000,'кН'),reading('Вес условного аппарата',s.mass*10/1000,'кН'),reading('Динамическое давление',1.2*a*a/2,'Па')],force>=s.mass*10,'L = Cₗρv²S/2','В этой модели подъёмная сила растёт пропорционально квадрату скорости. Давление на крыле связано с изменением импульса воздуха.',force/(s.mass*20));
    }
    case 'carnot': {
      const valid=a>b,efficiency=valid?1-b/a:0;
      return result([reading('Предельный КПД',efficiency*100,'%'),reading('Максимальная работа',c*efficiency,'кДж'),reading('Теплота холодильнику',c*(1-efficiency),'кДж')],valid,'ηmax = 1 − Tхол/Tнагр; Amax = ηmaxQ',valid?'Температурный перепад задаёт верхнюю границу эффективности.':'Нагреватель должен быть горячее холодильника для выбранного направления цикла.',efficiency);
    }
    case 'melting': {
      const energy=a*b*.6,needed=c/1000*(500*1500+270000),fraction=energy/needed;
      return result([reading('Поглощённая энергия',energy,'Дж'),reading('Нужно для нагрева и плавления',needed,'Дж'),reading('Доля необходимой энергии',fraction*100,'%')],fraction>=1 && fraction<=1.5,'Q = m[c(Tпл − T₀) + λ]; Eпогл = 0,6Pt','Сначала металл нагревается до температуры плавления, затем энергия расходуется на фазовый переход.',fraction/1.5);
    }
    case 'capacitor': {
      const capacitance=8.854e-12*c*(a/10000)/(b/1000)*1e12;
      return result([reading('Ёмкость ячейки',capacitance,'пФ'),reading('Площадь электродов',a/10000,'м²'),reading('Эффективный зазор',b/1000,'м')],capacitance>=1 && capacitance<=100,'C = ε₀εS/d','Увеличение проницаемости или площади повышает ёмкость, увеличение зазора уменьшает её.',capacitance/100);
    }
    case 'balloon': {
      const rhoAir=b*1000*.029/(8.31*250),rhoHe=b*1000*.004/(8.31*250),lift=(rhoAir-rhoHe)*a*10;
      return result([reading('Плотность окружающего воздуха',rhoAir,'кг/м³'),reading('Чистая подъёмная сила оболочки',lift,'Н'),reading('Вес оболочки и нагрузки',c*10,'Н')],lift>=c*10,'ρ = pM/(RT); Fпод = (ρвозд − ρHe)gV','При фиксированном объёме снижение внешнего давления уменьшает разность плотностей и подъёмную силу.',lift/(c*20));
    }
    case 'humidity': {
      const gamma=Math.log(b/100)+17.62*a/(243.12+a),dew=243.12*gamma/(17.62-gamma);
      return result([reading('Точка росы',dew,'°C'),reading('Температура поверхности',c,'°C'),reading('Запас над точкой росы',c-dew,'°C')],c>dew,'γ = ln(φ) + 17,62T/(243,12 + T); Tр = 243,12γ/(17,62 − γ)','Если поверхность холоднее точки росы, водяной пар может конденсироваться на ней.',b/100);
    }
    case 'pneumatic': {
      const work=a*1e5*b*1e-6,power=.7*work*c;
      return result([reading('Работа воздуха за удар',work,'Дж'),reading('Полезная энергия удара',work*.7,'Дж'),reading('Полезная мощность',power,'Вт')],power<=500,'A = pΔV; Pпол = ηAf','Избыточное давление совершает работу при расширении рабочего объёма. Частота определяет среднюю мощность.',power/500);
    }
    case 'fission': {
      const nuclei=a/235*6.022e23*b/100,energy=nuclei*200*1.602e-13;
      return result([reading('Число делений',nuclei/1e20,'10²⁰'),reading('Тепловая энергия',energy/1e9,'ГДж'),reading('Полезная энергия',energy*c/100/1e9,'ГДж')],true,'N = (m/M)Nₐ; E = NEдел; Eпол = ηE','Малая масса ядерного топлива может дать большую теплоту; турбина преобразует лишь часть в полезную энергию.',b/100);
    }
    case 'induction': {
      const amplitude=a*2*Math.PI*(c*1000)*b*1e-6,rms=amplitude/Math.sqrt(2);
      return result([reading('Амплитуда ЭДС',amplitude,'В'),reading('Действующая ЭДС',rms,'В'),reading('Период поля',1e6/(c*1000),'мкс')],rms>=3 && rms<=12,'εmax = NωΦmax; εдейств = εmax/√2','Более быстрое изменение магнитного потока увеличивает наведённую ЭДС.',rms/12);
    }
    case 'solar': {
      const incident=a*b,power=incident*c/100;
      return result([reading('Падающая мощность',incident,'Вт'),reading('Электрическая мощность',power,'Вт'),reading('Остальная мощность',incident-power,'Вт')],power>=300,'Pэл = ηIS','Фотоэффект создаёт носители заряда; энергетический КПД определяет долю потока, превращённую в электричество.',power/600);
    }
    case 'absorption': {
      const red=Math.exp(-b*a),ir=Math.exp(-c*a);
      return result([reading('Красный канал I/I₀',red*100,'%'),reading('ИК-канал I/I₀',ir*100,'%'),reading('Отношение сигналов',red/ir,'')],red>=.01 && ir>=.01,'I/I₀ = e^(−μd)','Разные коэффициенты поглощения создают разные сигналы. Перевод в SpO₂ требует калибровки и здесь не выполняется.',(red+ir)/2);
    }
    case 'resonance': {
      const frequency=42.58*a,detuning=b-frequency,response=1/(1+(2*detuning/c)**2);
      return result([reading('Частота Лармора',frequency,'МГц'),reading('Расстройка частоты',detuning,'МГц'),reading('Нормированный отклик',response*100,'%')],Math.abs(detuning)<=c/2,'f₀ = 42,58B МГц; отклик = 1/[1 + (2Δf/δf)²]','Магнитное поле задаёт резонансную частоту; отклик максимален при совпадении с частотой радиосигнала.',response);
    }
    case 'magnetic': {
      const force=a*b*c;
      return result([reading('Сила Ампера',force,'Н'),reading('Вес условной нагрузки',s.mass*10,'Н'),reading('Результирующая сила вверх',force-s.mass*10,'Н')],force>=s.mass*10,'Fₐ = BIl при α = 90°','Ток и магнитное поле создают силу. Для устойчивой реальной левитации нужен контроль положения.',force/(s.mass*20));
    }
    case 'beam': {
      const energy=a*b,fluence=energy/c;
      return result([reading('Энергия импульса',energy,'Дж'),reading('Плотность мощности',a/c,'Вт/мм²'),reading('Плотность энергии',fluence,'Дж/мм²')],fluence<=2,'E = Pt; H = E/S','При той же энергии уменьшение площади пятна повышает плотность энергии. Условный порог относится только к учебному образцу.',fluence/2);
    }
    case 'electron': {
      const charge=1.602e-19,mass=9.109e-31,light=299792458,energy=charge*a*1000;
      const momentum=Math.sqrt((energy/light)**2+2*mass*energy),radius=momentum/(charge*b/1000),angle=c/100/radius;
      return result([reading('Длина волны де Бройля',6.626e-34/momentum*1e12,'пм'),reading('Радиус траектории',radius*1000,'мм'),reading('Поворот пучка',angle,'рад')],angle<.4,'p = √[(E/c)² + 2mE]; λ = h/p; r = p/(eB)','Ускорение уменьшает длину волны электрона; магнитное поле искривляет траекторию.',angle/.4);
    }
    case 'relativity': {
      const light=299792458,radius=6371e3,gm=3.986e14,seconds=c*3600;
      const gravity=gm*(1/radius-1/(radius+b*1000))/light**2*seconds*1e6;
      const motion=-((a*1000)**2)/(2*light**2)*seconds*1e6;
      return result([reading('Гравитационная поправка',gravity,'мкс'),reading('Кинематическая поправка',motion,'мкс'),reading('Суммарный сдвиг',gravity+motion,'мкс')],true,'Δt/t ≈ GM(1/R − 1/r)/c² − v²/(2c²)','Высота ускоряет ход спутниковых часов относительно поверхности, а орбитальная скорость замедляет его.',Math.min(1,Math.abs(gravity+motion)/80));
    }
    case 'plasma': {
      const pressure=2*c*1e19*a*1000*1.602e-19,magnetic=b*b/(2*4*Math.PI*1e-7),beta=pressure/magnetic;
      return result([reading('Давление плазмы',pressure/1000,'кПа'),reading('Магнитное давление',magnetic/1e6,'МПа'),reading('Отношение β',beta*100,'%')],beta<=.05,'p = 2nkT; pмаг = B²/(2μ₀); β = p/pмаг','Сильное поле увеличивает магнитное давление. Малое β не гарантирует устойчивость или энергетический выигрыш реактора.',beta/.05);
    }
    case 'suction': {
      const force=a*b/10000,power=a*c/3600;
      return result([reading('Сила перепада на площадке',force,'Н'),reading('Мощность потока воздуха',power,'Вт'),reading('Расход в системе СИ',c/3600,'м³/с')],c>=15 && power<=50,'F = ΔpS; Pпотока = ΔpQ','Перепад давления заставляет воздух двигаться. При данном перепаде больший расход требует большей мощности потока.',power/50);
    }
    case 'elevator': {
      const imbalance=(a-b)*10,acceleration=(c-imbalance)/(a+b);
      return result([reading('Ускорение кабины вверх',acceleration,'м/с²'),reading('Разность весов',imbalance,'Н'),reading('Вес кабины с нагрузкой',a*10,'Н')],Math.abs(acceleration)<=1,'Fпр − (mк − mп)g = (mк + mп)a','Противовес компенсирует часть веса кабины, но обе массы участвуют в разгоне.',.5+acceleration/10);
    }
    case 'barometer': {
      const force=(a*1000-101325)*b/10000,extension=force/c;
      return result([reading('Сила относительно опорного состояния',force,'Н'),reading('Деформация пружины',extension*1000,'мм'),reading('Разность давлений',a-101.325,'кПа')],Math.abs(extension)<=s.stroke,'ΔF = ΔpS; x = ΔF/k','Мембрана превращает разность давлений в силу, а упругость — в измеряемое перемещение.',.5+extension/(2*s.stroke));
    }
  }
}

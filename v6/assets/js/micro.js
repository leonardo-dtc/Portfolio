'use strict';
/* v6 · micro.js: through the microscope. A hidden journey (round eight,
   Leonardo, 2026-12-28: "The microscope ... where you can interact with all of
   the organelles, look at their processes like transcription, cellular
   division, etc."). Space goes out from the pond; this goes in, from the
   microscope on the bench in the lab, down to one carbon atom.

     lab > slide > cell > nucleus > dna > atom
           slide > division
                   cell > ribosome > golgi
                   cell > mito, membrane, lysosome, skeleton
                          mito > water > proton > (it goes off) > lab

   The first row is the way down, and it has to be as plain as the way back
   (Leonardo, 2026-12-30, could not find the carbon atom). So every place on it but
   the last has three things that say the same: a second lens ('in') under the one that goes
   back ('up'), with the next place in it; the thing itself, which is the only one
   that beckons (A.beckon); and the line under the title, which names it. The rooms
   beside the way have only 'up'.

   One scene, 'micro', a place for each spot on that map (#micro/<place>);
   journey.js is the shell and has the contract of a place, a spot and a film.
   This file holds the map and the words. The places are files of their own,
   fetched when the lab opens (V6.load('micro')):
     micro-art.js        what they are all drawn with, and him in his drop of water
     micro-slide.js      slide, division       micro-cell.js      cell
     micro-nucleus.js    nucleus, dna          micro-protein.js   ribosome, golgi
     micro-energy.js     mito, membrane        micro-move.js      lysosome, skeleton
     micro-atom.js       atom                  micro-travel.js    the films
     micro-bang.js       water, proton, and what comes of splitting it

   THE WORDS a visitor reads are all in W0, so TEXT.md can list them; a place
   takes its words from there and adds none of its own. A process that goes in
   steps has them in its spot's `steps`, one { title, line, act } each: act is what
   the next click does (`to`: that click travels there instead). The spot's own
   words are what is shown before the first. The facts were checked on 2026-12-28
   (REFERENCES.md, "Round eight: the cell"). A spot 'in' belongs only to a place that
   has the lens (A.DOWN). */
(function () {
  const V6 = window.V6 = window.V6 || {};
  if (!V6.journey) return;
  const N = V6.micro = V6.micro || {};
  const W0 = {
    title: 'Through the microscope',
    door: { title: 'Microscope', line: 'Living cells, a few hundred times larger than life.', act: 'look closer' },   // on the bench in the lab
    click: 'Click to', tap: 'Tap again to', tapNow: 'Tap to',
    slide: { title: 'On the slide', line: 'These are living cells in a drop of water. Go into the big one.', spots: {
      up: { title: 'The eyepiece', line: 'That\'s my own eye up there.', act: 'go back to the lab' },
      in: { title: 'Zoom in', line: 'Into the big cell.', act: 'go in' },
      cell: { title: 'A cell', line: 'It\'s about 40 micrometers wide, so 25 in a row would make one millimeter.', act: 'go inside' },
      dividing: { title: 'A cell about to divide', line: 'It has copied all of its DNA, let go of the glass, and pulled itself into a ball.', act: 'watch it' },
      hunter: { title: 'White blood cell', line: 'It crawls after bacteria and swallows whatever it catches.', act: 'give it one to chase' },
      me: { title: 'Me', act: 'swim' }
    } },
    division: { title: 'Cell division', line: 'This is one cell becoming two, one click at a time.', spots: {
      up: { title: 'Zoom out', line: 'Back to the slide.', act: 'go back' },
      me: { title: 'Me', act: 'hold on to a fiber' },
      cell: { title: 'Before it starts', line: 'Every chromosome is already copied, but they\'re still loose, like thread.', act: 'start', steps: [
        { title: 'Prophase', line: 'The DNA winds up into chromosomes, copies side by side. I drew 8, but a human cell has 46.', act: 'go on' },
        { title: 'Prometaphase', line: 'The wall of the nucleus breaks up, so fibers can catch each chromosome from both sides.', act: 'go on' },
        { title: 'Metaphase', line: 'They line up across the middle, and nothing splits until every one of them is held.', act: 'go on' },
        { title: 'Anaphase', line: 'The copies let go of each other and are pulled apart, one set to each side.', act: 'go on' },
        { title: 'Telophase', line: 'A new nucleus forms around each set, and the chromosomes loosen again.', act: 'go on' },
        { title: 'Cytokinesis', line: 'A ring of protein tightens around the middle, like a drawstring.', act: 'go on' },
        { title: 'Two cells', line: 'Each has the same DNA as the cell it came from.', act: 'watch it again' }
      ] }
    } },
    cell: { title: 'Inside a cell', line: 'Every part has a job, so pick any of them. The purple nucleus goes deeper.', spots: {
      up: { title: 'Zoom out', line: 'Back to the slide.', act: 'go back' },
      in: { title: 'Zoom in', line: 'Into the nucleus.', act: 'go in' },
      me: { title: 'Me', act: 'push off' },
      nucleus: { title: 'Nucleus', line: 'There are about 2 meters (over 6 feet) of DNA packed in here.', act: 'go inside' },
      nucleolus: { title: 'Nucleolus', line: 'This is where the parts of ribosomes are made.', act: 'make some' },
      rough: { title: 'Rough ER', line: 'Its sheets are covered in ribosomes, so proteins are made here and then folded.', act: 'see one being made' },
      smooth: { title: 'Smooth ER', line: 'It makes fats and stores calcium.', act: 'let the calcium out' },
      ribosome: { title: 'Ribosomes', line: 'They build proteins, and a cell has millions of them.', act: 'start one' },
      golgi: { title: 'Golgi apparatus', line: 'It sorts proteins and sends them where they belong.', act: 'go to the sorting' },
      vesicle: { title: 'Vesicle', line: 'A small bubble that carries things between the parts.', act: 'send it off' },
      lysosome: { title: 'Lysosome', line: 'It breaks down worn-out parts so they can be used again.', act: 'go inside' },
      peroxisome: { title: 'Peroxisome', line: 'It makes hydrogen peroxide and then cleans it up into water and oxygen.', act: 'make it fizz' },
      mito: { title: 'Mitochondrion', line: 'You probably know this one. It makes most of the ATP that runs the cell.', act: 'go inside' },
      centrosome: { title: 'Centrosome', line: 'Most of the cell\'s tracks start here. A cell that\'s dividing has two.', act: 'see the cell divide' },
      microtubule: { title: 'Microtubule', line: 'A hollow track that motor proteins walk along.', act: 'follow one' },
      actin: { title: 'Actin', line: 'These thin fibers push the edge of the cell forward.', act: 'push' },
      filament: { title: 'Intermediate filaments', line: 'Tough ropes that keep the cell from tearing.', act: 'pull on them' },
      membrane: { title: 'Cell membrane', line: 'It decides what comes in and what goes out.', act: 'look closer' },
      cytosol: { title: 'Cytosol', line: 'It\'s mostly water, but it\'s packed with proteins that never stop moving.', act: 'watch them bump' }
    } },
    nucleus: { title: 'Inside the nucleus', line: 'The DNA in here is wound on spools, and you can unwind it to go on.', spots: {
      up: { title: 'Zoom out', line: 'Back to the cell.', act: 'go back' },
      in: { title: 'Zoom in', line: 'Down to the DNA.', act: 'go in' },
      me: { title: 'Me', act: 'float over' },
      polymerase: { title: 'RNA polymerase', line: 'It reads one gene and writes a copy of it in RNA, which is called transcription.', act: 'start', steps: [
        { title: 'It opens the DNA', line: 'The two strands come apart, about a dozen letters at a time.', act: 'let it read' },
        { title: 'It copies the gene', line: 'It copies about 60 letters a second. Wherever DNA has a T, RNA has a U.', act: 'go on' },
        { title: 'A cap goes on', line: 'Once about 20 letters are out, the front end gets one.', act: 'go on' },
        { title: 'Parts come out', line: 'Splicing cuts out the parts that aren\'t needed and joins up the ends.', act: 'go on' },
        { title: 'It lets go', line: 'The copy is cut free and gets a tail of about 200 A\'s in a row.', act: 'send it out' },
        { title: 'Messenger RNA', line: 'It slips out through a pore, on its way to a ribosome.', act: 'follow it', to: 'ribosome' }
      ] },
      chromatin: { title: 'Chromatin', line: 'DNA wrapped around proteins called histones, like thread on spools.', act: 'unwind it and go in' },
      nucleolus: { title: 'Nucleolus', line: 'Parts of ribosomes are put together here, even though it has no wall of its own.', act: 'make some' },
      pore: { title: 'Nuclear pore', line: 'There are a few thousand of these gates, and anything large needs the right pass.', act: 'let something through' }
    } },
    dna: { title: 'DNA', line: 'The gray ball marked C is a carbon atom, and you can go inside it.', spots: {
      up: { title: 'Zoom out', line: 'Back to the nucleus.', act: 'go back' },
      in: { title: 'Zoom in', line: 'Into the carbon atom.', act: 'go in' },
      me: { title: 'Me', act: 'climb' },
      at: { title: 'A and T', line: 'Two hydrogen bonds hold them together. There are about 6 billion pairs like this in one cell.', act: 'pull them apart' },
      gc: { title: 'G and C', line: 'This pair has three hydrogen bonds, so it holds on tighter.', act: 'pull them apart' },
      helicase: { title: 'Helicase', line: 'It unzips the two strands so that both can be copied.', act: 'copy the DNA', steps: [
        { title: 'Helicase unzips it', line: 'Each old strand is the pattern for a new one.', act: 'go on' },
        { title: 'The leading strand', line: 'This one gets built in one piece, right behind the helicase.', act: 'go on' },
        { title: 'The lagging strand', line: 'This one has to be built backward, in pieces of 100 to 200 letters.', act: 'go on' },
        { title: 'Ligase joins the pieces', line: 'Now both new strands are whole.', act: 'go on' },
        { title: 'Two copies', line: 'Each has one old strand and one new one. A cell needs 6 to 10 hours to copy all of it.', act: 'start over' }
      ] },
      carbon: { title: 'A carbon atom', line: 'The backbone has five of them for every letter.', act: 'go inside' }
    } },
    ribosome: { title: 'A ribosome', line: 'This is translation: it reads the message three letters at a time.', spots: {
      up: { title: 'Zoom out', line: 'Back to the cell.', act: 'go back' },
      me: { title: 'Me', act: 'hold on' },
      ribosome: { title: 'Ribosome', line: 'It comes in two parts that close around the message.', act: 'start reading', steps: [
        { title: 'It starts at AUG', line: 'Those three letters are the signal to begin.', act: 'bring the next one' },
        { title: 'A match comes in', line: 'Transfer RNA with the matching letters carries in the next amino acid.', act: 'join them' },
        { title: 'The chain moves over', line: 'The whole chain gets handed over to the new amino acid.', act: 'take a step' },
        { title: 'It steps along', line: 'It moves three letters forward, 5 or 6 times every second.', act: 'read to the end' },
        { title: 'Stop', line: 'Nothing matches UAG, so it lets go of the chain.', act: 'start over' }
      ] },
      mrna: { title: 'Messenger RNA', line: 'Three letters make a codon, which stands for one amino acid.', act: 'read it' },
      trna: { title: 'Transfer RNA', line: 'It has three letters on one end and the amino acid that goes with them on the other.', act: 'load it' },
      chain: { title: 'The new protein', line: 'It\'s a chain of amino acids that folds up as it grows.', act: 'let it fold' },
      golgi: { title: 'A finished protein', line: 'It leaves in a bubble for the Golgi.', act: 'follow it' }
    } },
    golgi: { title: 'The Golgi apparatus', line: 'Proteins come in on one side, get labeled, and leave on the other.', spots: {
      up: { title: 'Zoom out', line: 'Back to the cell.', act: 'go back' },
      me: { title: 'Me', act: 'ride a package' },
      arrive: { title: 'From the ER', line: 'New proteins arrive here in small bubbles.', act: 'send one in' },
      stack: { title: 'The stack', line: 'Each sac changes the sugars on a protein, and the whole trip takes 10 to 15 minutes.', act: 'move it along' },
      ship: { title: 'Out of the cell', line: 'The bubble joins the membrane and opens to the outside.', act: 'ship it' },
      acid: { title: 'To a lysosome', line: 'Some enzymes carry a sugar tag that sends them there.', act: 'send one' }
    } },
    mito: { title: 'Inside a mitochondrion', line: 'Food and oxygen come in, and ATP goes out.', spots: {
      up: { title: 'Zoom out', line: 'Back to the cell.', act: 'go back' },
      me: { title: 'Me', act: 'ride the rotor' },
      chain: { title: 'Electron transport chain', line: 'As electrons from food are handed along, protons get pumped across.', act: 'send two through', steps: [
        { title: 'Complex I', line: 'It takes two electrons and pumps 4 protons across the membrane.', act: 'pass them on' },
        { title: 'Complex III', line: 'A small carrier inside the membrane brings them here, and 4 more protons go across.', act: 'pass them on' },
        { title: 'Complex IV', line: 'It pumps 2 more protons and hands the electrons to oxygen, which makes water.', act: 'send two more' }
      ] },
      protons: { title: 'Protons', line: 'They\'re crowded on one side and pushing to get back.', act: 'let them through' },
      synthase: { title: 'ATP synthase', line: 'Protons turn it 100 to 300 times a second, and every full turn makes 3 ATP.', act: 'spin it' },
      oxygen: { title: 'Oxygen', line: 'It takes the electrons at the end and becomes water, which is why I need to breathe.', act: 'make water' },
      dna: { title: 'Its own DNA', line: 'It\'s a small loop with 37 genes, and you got yours from your mother.', act: 'turn it' },
      water: { title: 'Water', line: 'Complex IV just made this one out of oxygen, two protons, and two electrons.', act: 'look closer' }
    } },
    water: { title: 'One water molecule', line: 'It\'s two hydrogens and one oxygen. You can go into either hydrogen.', spots: {
      up: { title: 'Zoom out', line: 'Back to the mitochondrion.', act: 'go back' },
      me: { title: 'Me', act: 'sit on the oxygen' },
      oxygen: { title: 'Oxygen', line: 'It pulls harder on the electrons they share, so this side is slightly negative.', act: 'turn it around' },
      h1: { title: 'Hydrogen', line: 'This side is slightly positive, so it sticks to the oxygen of the next molecule.', act: 'go inside' },
      h2: { title: 'The other hydrogen', line: 'It sits at an angle of about 104.5 degrees to the first one.', act: 'go inside' },
      bond: { title: 'Hydrogen bond', line: 'It holds two molecules together, but only for a few trillionths of a second.', act: 'pull it apart' }
    } },
    proton: { title: 'Inside a hydrogen atom', line: 'The nucleus is one proton. I put it in a clamp, and I brought a hammer.', spots: {
      up: { title: 'Zoom out', line: 'Back to the water molecule.', act: 'go back' },
      me: { title: 'Me', act: 'check my goggles' },
      proton: { title: 'A proton', line: 'The atom around it is about 60,000 times wider.', act: 'poke it' },
      button: { title: 'Split the atom', line: 'A hydrogen nucleus is a single proton, so there\'s nothing in it to split.', act: 'try anyway' }
    }, after: 'It went off anyway. I\'m fine, but my face is covered in soot.' },
    membrane: { title: 'The cell membrane', line: 'Two layers of fat molecules, tails in, heads out.', spots: {
      up: { title: 'Zoom out', line: 'Back to the cell.', act: 'go back' },
      me: { title: 'Me', act: 'bounce on it' },
      pump: { title: 'Sodium-potassium pump', line: 'Even when I\'m resting, about a fifth of my energy goes into pumps like this one.', act: 'run it', steps: [
        { title: 'Three sodium get on', line: 'They come from inside the cell, and one ATP pays for the turn.', act: 'turn it' },
        { title: 'It opens to the outside', line: 'The sodium leaves, and two potassium get on.', act: 'turn it back' },
        { title: 'It opens to the inside', line: 'The potassium goes in. Three out, two in, every time.', act: 'run it again' }
      ] },
      channel: { title: 'Ion channel', line: 'It\'s a gate, and when it opens about 10 million ions rush through every second.', act: 'open it' },
      lipid: { title: 'Lipids', line: 'Nothing holds them in place, so they trade spots with their neighbors all the time.', act: 'give one a push' },
      catch: { title: 'Receptors', line: 'When enough of them catch something, the membrane folds in around it.', act: 'bring it in', steps: [
        { title: 'They gather', line: 'A cage of protein called clathrin builds up on the inside.', act: 'fold it in' },
        { title: 'It folds in', line: 'The membrane bends inward until the bubble hangs by a neck.', act: 'pinch it off' },
        { title: 'It comes loose', line: 'The cage falls apart right away, and the bubble drifts off into the cell.', act: 'catch more' }
      ] }
    } },
    lysosome: { title: 'Inside a lysosome', line: 'It\'s about as acidic as coffee in here, but my drop keeps it out.', spots: {
      up: { title: 'Zoom out', line: 'Back to the cell.', act: 'go back' },
      me: { title: 'Me', act: 'keep my distance' },
      worn: { title: 'A worn-out mitochondrion', line: 'It\'s been marked for recycling.', act: 'wrap it up', steps: [
        { title: 'Wrapped up', line: 'A skin two layers thick grows around it until it\'s closed in.', act: 'bring it here' },
        { title: 'It joins the lysosome', line: 'The outer layer opens into it, and the rest slides inside.', act: 'take it apart' },
        { title: 'Taken apart', line: 'Enzymes cut it into small pieces. It\'s called autophagy, which means self-eating.', act: 'use the pieces' },
        { title: 'Used again', line: 'The pieces go back out, and the cell builds new parts with them.', act: 'start over' }
      ] },
      enzyme: { title: 'Enzymes', line: 'There are about 60 kinds, each good at cutting something different.', act: 'set them going' },
      pump: { title: 'Proton pump', line: 'It keeps the inside at least 100 times as acidic as the fluid outside.', act: 'pump' },
      out: { title: 'What is left', line: 'Amino acids, sugars, and fats go back out to be used again.', act: 'let them out' }
    } },
    skeleton: { title: 'On a microtubule', line: 'This is how things get from one end of a cell to the other.', spots: {
      up: { title: 'Zoom out', line: 'Back to the cell.', act: 'go back' },
      me: { title: 'Me', act: 'ride along' },
      kinesin: { title: 'Kinesin', line: 'It really does walk, about 100 steps a second, toward the edge of the cell.', act: 'see one step slowly', steps: [
        { title: 'ATP lands on the front foot', line: 'That throws the back foot forward.', act: 'let it swing' },
        { title: 'The back foot swings past', line: 'It lands 16 nanometers ahead of where it was.', act: 'pull the load' },
        { title: 'One step', line: 'All of that moved the load 8 nanometers, and it cost one ATP.', act: 'take another' }
      ] },
      dynein: { title: 'Dynein', line: 'It walks the other way, back toward the middle of the cell.', act: 'send it back' },
      cargo: { title: 'The cargo', line: 'This bubble is much bigger than the motors pulling it.', act: 'load it' },
      track: { title: 'The track', line: 'A hollow tube of 13 strands, 25 nanometers across.', act: 'look inside' },
      tip: { title: 'The growing end', line: 'It adds pieces slowly, and it can fall apart all at once.', act: 'let it go' }
    } },
    atom: { title: 'A carbon atom', line: 'Each dot is a place where an electron could be. Drag to turn it.', spots: {
      up: { title: 'Zoom out', line: 'Back to the DNA.', act: 'go back' },
      alone: { title: 'Alone', line: 'One carbon atom with its own orbitals.', act: 'send the other atom away' },
      bonded: { title: 'Bonded', line: 'A second carbon atom comes in, and their orbitals combine.', act: 'bring it in' },
      all: { title: 'All', line: 'All the orbitals that have electrons in them.', act: 'see them together' },
      s1: { title: '1s', line: 'Two electrons fill it. They stay about six times closer to the nucleus than the others do.', act: 'keep it in view' },
      s2: { title: '2s', line: 'It\'s round too, and it holds two electrons. There\'s a thin gap inside it where they\'re never found.', act: 'keep it in view' },
      px: { title: '2p, along x', line: 'It holds one electron, which is inside the shape about 60% of the time. The two colors are the two signs of its wave function.', act: 'keep it in view' },
      py: { title: '2p, along y', line: 'It has the same shape, turned toward y, and it holds one electron too.', act: 'keep it in view' },
      pz: { title: '2p, along z', line: 'It\'s empty, because the last two electrons each took one of the other two. The faint shape is where one would go.', act: 'keep it in view' },
      sigma: { title: 'Sigma bond', line: 'The two orbitals along x meet head-on and join between the atoms. Two electrons fill it, and in a real molecule some of the 2s mixes in.', act: 'keep it in view' },
      sigmaAnti: { title: 'Antibonding sigma', line: 'Here the same two cancel out between the atoms, and an electron would need more energy. It stays empty.', act: 'keep it in view' },
      pi: { title: 'Pi bond', line: 'The two orbitals along y stand side by side and join above and below the atoms. Two electrons fill it.', act: 'keep it in view' },
      piAnti: { title: 'Antibonding pi', line: 'Here they cancel out between the atoms, so it sits higher in energy. It stays empty too.', act: 'keep it in view' },
      nucleus: { title: 'The nucleus', line: '6 protons and 6 neutrons. If it were a puck, the atom would be about 5 km (3 miles) wide.', act: 'look closer' },
      electrons: { title: 'Electrons', line: 'They don\'t run on tracks. The cloud is where they\'re likely to be, and you can drag it or use the arrow keys to turn it.', act: 'catch one' },
      me: { title: 'Me', act: 'fall through it' }
    }, pair: { title: 'Two carbons', line: 'They share four electrons in a double bond, like the ones in the letters of DNA.' }, back: 'see all of them again', energy: 'Energy' }
  };
  const PLACES = ['slide', 'division', 'cell', 'nucleus', 'dna', 'ribosome', 'golgi', 'mito', 'membrane', 'lysosome', 'skeleton', 'atom', 'water', 'proton'];
  V6.journey('micro', { object: N, words: W0, places: PLACES, first: 'slide', gate: 'scope', from: 'lab', bed: 'amb.micro', pick: 'micro.pick' });
})();

/* global D3 */

// Initialize an HTML table of the data. Modeled after Mike Bostock's
// Reusable Chart framework https://bost.ocks.org/mike/chart/
// Rows can be brushed with a click-and-drag; the selection is sent out
// through the dispatcher, and updateSelection() highlights rows that were
// selected in the other charts (linking).
function table() {

  let ourBrush = null,
    selectableElements = d3.select(null),
    dispatcher;

  // Create the table inside the div with the id
  // specified by the selector using the given data
  function chart(selector, data) {
    let table = d3.select(selector)
      .append("table")
        .classed("my-table", true);

    // Here, we grab the labels of the first item in the dataset
    //  and store them as the headers of the table.
    let tableHeaders = Object.keys(data[0]);

    // --- Header row: one <th> per column ---
    let tr = table.append('thead').append('tr')
    tr.selectAll('th').data(tableHeaders).enter().append('th').text((d) => d)

    // --- Body: one <tr> per datum (year) ---
    let rows = table.append('tbody')
      .selectAll('tr')
      .data(data)
      .enter()
      .append('tr');

    // One cell per column, in the same order as the headers
    rows.selectAll('td')
      .data(d => tableHeaders.map(key => d[key]))
      .enter()
      .append('td')
        .text(d => d);

    selectableElements = rows;

    // --- Brushing ---
    // d3.brush only works on SVG, so we rebuild it from mouse events:
    // mousedown starts a selection, dragging over rows extends it to a
    // contiguous range, and mouseup anywhere ends it.
    let isBrushing = false, // true while the mouse button is held down
      startIndex = -1;      // index of the row where the brush started

    // Don't select the cell text while dragging across rows
    table.classed("text-unselectable", true);

    rows
      // Start a new brush on the pressed row
      .on("mousedown", (event, d) => {
        isBrushing = true;
        startIndex = data.indexOf(d);
        brushTo(startIndex);
      })
      // Hover highlight, and extend the brush while dragging
      .on("mouseover", (event, d) => {
        d3.select(event.currentTarget).classed("mouseover", true);
        if (isBrushing) brushTo(data.indexOf(d));
      })
      .on("mouseout", (event) => {
        d3.select(event.currentTarget).classed("mouseover", false);
      });

    // End the brush wherever the mouse is released, even outside the table
    d3.select(window).on("mouseup.table", () => {
      isBrushing = false;
    });

    // Select every row between the start row and the given row (inclusive),
    // then let the other charts know about our selection
    function brushTo(endIndex) {
      const lo = Math.min(startIndex, endIndex),
        hi = Math.max(startIndex, endIndex);

      rows.classed("selected", (d, i) => lo <= i && i <= hi);

      // Get the name of our dispatcher's event
      let dispatchString = Object.getOwnPropertyNames(dispatcher._)[0];

      // Let other charts know about our selection
      dispatcher.call(dispatchString, this, table.selectAll("tr.selected").data());
    }

    return chart;
  }

  // Gets or sets the dispatcher we use for selection events
  chart.selectionDispatcher = function (_) {
    if (!arguments.length) return dispatcher;
    dispatcher = _;
    return chart;
  };

  // Given selected data from another visualization 
  // select the relevant elements here (linking)
  chart.updateSelection = function (selectedData) {
    if (!arguments.length) return;

    // Select an element if its datum was selected
    selectableElements.classed("selected", d => {
      return selectedData.includes(d)
    });
  };

  return chart;
}